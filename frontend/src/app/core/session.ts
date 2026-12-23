import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Api, ApiConfig } from './api';
import { ROLES, Role } from './models';
import { Oidc, OidcTokens } from './oidc';
import { readStorage, writeStorage } from './storage';
import { Toast } from './toast';

export const REFRESH_KEY = 'class-admin.refresh';

export interface User {
  id: string;
  username: string;
  fullName: string;
  role: Role;
  tenantId: string | null;
}
type Me = Omit<User, 'role'> & { role: string };
export interface Registration {
  centerName: string;
  fullName: string;
  username: string;
  password: string;
}
interface Stored {
  base: string;
  token: string;
  userId: string;
}

/**
 * Phiên đăng nhập qua Keycloak. Access token chỉ nằm trong bộ nhớ; refresh token (dùng một lần) nằm ở
 * localStorage, nên mọi việc đọc rồi đổi nó đều làm dưới một khóa chung giữa các tab.
 * Vai chỉ dùng để hiển thị, máy chủ mới là nơi kiểm quyền.
 */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly api = inject(Api);
  private readonly config = inject(ApiConfig);
  private readonly oidc = inject(Oidc);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly _user = signal<User | null>(null);
  private access: string | null = null;
  private refreshing?: Promise<boolean>;
  /** Tăng mỗi khi đổi người dùng, để bỏ kết quả của phiên cũ. */
  private epoch = 0;
  private readonly resets: (() => void)[] = [];

  readonly user = this._user.asReadonly();
  readonly role = computed(() => this._user()?.role ?? null);

  constructor() {
    globalThis.addEventListener?.('storage', (e) => {
      if (e.key === REFRESH_KEY) this.otherTab();
    });
  }

  accessToken(): string | null {
    return this.access;
  }

  /** Kho dữ liệu đăng ký ở đây để xóa sạch khi đăng xuất. */
  onReset(reset: () => void): void {
    this.resets.push(reset);
  }

  /** Sang trang đăng nhập của Keycloak. */
  login(loginHint?: string): Promise<void> {
    return this.oidc.begin({ loginHint });
  }

  changePassword(): Promise<void> {
    return this.oidc.begin({ action: 'UPDATE_PASSWORD' });
  }

  /** Tạo trung tâm mới rồi đăng nhập bằng tài khoản vừa tạo. */
  async register(data: Registration): Promise<void> {
    await this.api.post('/auth/register', data);
    await this.login(data.username);
  }

  /** Keycloak trả về code: đổi lấy token rồi hỏi app "tôi là ai". */
  async complete(code: string, state: string): Promise<User | null> {
    const tokens = await this.oidc.exchange(code, state);
    if (!tokens) return null;
    return this.exclusive(async () => {
      return this.apply(tokens);
    });
  }

  async logout(): Promise<void> {
    await this.exclusive(async () => {
      const token = this.stored()?.token;
      this.clear();
      writeStorage(REFRESH_KEY, null);
      if (token) await this.oidc.end(token).catch(() => undefined);
    });
    await this.router.navigateByUrl('/login');
  }

  /** Có phiên đang lưu thì lấy lại, dùng khi mở lại trang. */
  async restore(): Promise<boolean> {
    if (this._user()) return true;
    if (!this.stored()) return false;
    try {
      return await this.refresh();
    } catch (error) {
      // Mất mạng hoặc máy chủ lỗi: giữ token để thử lại sau.
      if (error instanceof HttpErrorResponse) this.toast.show('Không kết nối được máy chủ.');
      return false;
    }
  }

  /** Nhiều yêu cầu cùng gọi thì chỉ làm mới một lần. false = hết phiên. */
  refresh(): Promise<boolean> {
    return (this.refreshing ??= this.exclusive(() => this.rotate()).finally(
      () => (this.refreshing = undefined),
    ));
  }

  /** Phiên không dùng được nữa: về trang đăng nhập. */
  expire(): void {
    if (!this._user()) return;
    this.clear();
    this.toast.show('Phiên đã hết hạn, hãy đăng nhập lại.');
    void this.router.navigateByUrl('/login');
  }

  private async rotate(retried = false): Promise<boolean> {
    const epoch = this.epoch;
    // Đọc trong khóa: tab khác có thể vừa đổi token.
    const token = this.stored()?.token;
    if (!token) return false;
    try {
      const tokens = await this.oidc.refresh(token);
      if (epoch !== this.epoch) return false;
      await this.apply(tokens);
      return true;
    } catch (error) {
      if (!(error instanceof HttpErrorResponse) || ![400, 401, 403].includes(error.status)) {
        throw error;
      }
      const now = this.stored()?.token;
      if (now && now !== token && !retried) return this.rotate(true);
      if (now === token) writeStorage(REFRESH_KEY, null);
      return false;
    }
  }

  private async apply(tokens: OidcTokens): Promise<User> {
    this.access = tokens.access_token;
    const base = this.config.base();
    // Lưu token mới trước: token cũ đã bị Keycloak hủy dù bước sau có lỗi mạng.
    const keep = (userId: string) =>
      writeStorage(
        REFRESH_KEY,
        JSON.stringify({ base, token: tokens.refresh_token, userId } satisfies Stored),
      );
    keep(this._user()?.id ?? this.stored()?.userId ?? '');
    let me: Me;
    try {
      me = await this.api.get<Me>('/auth/me', { silent: true });
    } catch (error) {
      // Keycloak cho vào nhưng app thì không (bị khóa, chưa gắn trung tâm): đóng phiên luôn.
      if (error instanceof HttpErrorResponse && error.status === 401) {
        this.access = null;
        writeStorage(REFRESH_KEY, null);
        await this.oidc.end(tokens.refresh_token).catch(() => undefined);
      }
      throw error;
    }
    const role = ROLES.find((r) => r === me.role.toLowerCase());
    if (!role) throw new Error('Vai không hợp lệ');
    const user: User = { ...me, role };
    const previous = this._user();
    if (previous && previous.id !== user.id) this.clear();
    this.access = tokens.access_token;
    keep(user.id);
    this._user.set(user);
    return user;
  }

  /** Token chỉ được gửi về đúng máy chủ đã cấp nó. */
  private stored(): Stored | null {
    try {
      const value = JSON.parse(readStorage(REFRESH_KEY) ?? 'null') as Stored | null;
      return value?.base === this.config.base() ? value : null;
    } catch {
      return null;
    }
  }

  private clear(): void {
    this.epoch++;
    this.access = null;
    this._user.set(null);
    for (const reset of this.resets) reset();
  }

  /** Tab khác đăng xuất hoặc đăng nhập người khác. */
  private otherTab(): void {
    const user = this._user();
    if (!user || this.stored()?.userId === user.id) return;
    this.clear();
    void this.router.navigateByUrl('/login');
  }

  private exclusive<T>(work: () => Promise<T>): Promise<T> {
    // Web Locks chỉ có ở https hoặc localhost.
    const locks = globalThis.navigator?.locks;
    return locks ? (locks.request(REFRESH_KEY, work) as Promise<T>) : work();
  }
}

export const homeOf = (role: Role): string => '/' + role;

/** Cho vào khi đã đăng nhập và vai nằm trong danh sách. */
export const requireRole =
  (...allowed: Role[]): CanActivateFn =>
  async () => {
    const session = inject(Session);
    const router = inject(Router);
    await session.restore();
    const role = session.role();
    if (role && allowed.includes(role)) return true;
    return router.parseUrl(role ? homeOf(role) : '/login');
  };

export const redirectIfEntered: CanActivateFn = async () => {
  const session = inject(Session);
  const router = inject(Router);
  await session.restore();
  const role = session.role();
  return role ? router.parseUrl(homeOf(role)) : true;
};
