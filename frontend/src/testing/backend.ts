import { HttpRequest, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app/app.routes';
import { apiInterceptor } from '../app/core/http.interceptor';
import { ClassRoom, Role, Student } from '../app/core/models';
import { Session } from '../app/core/session';
import { PENDING_KEY } from '../app/core/oidc';

/** Trả lời một đường dẫn: dữ liệu, hoặc hàm; Fail để trả lỗi. */
export class Fail {
  constructor(
    readonly status: number,
    readonly detail = 'Lỗi',
  ) {}
}
type Handler = unknown | ((request: HttpRequest<unknown>) => unknown);

export const BASE = 'http://localhost:8080/api';
export const KEYCLOAK = 'http://localhost:8180';

export const tenant = (change: object = {}) => ({
  id: 't1',
  name: 'Trung tâm 1',
  plan: 'FREE',
  pro: false,
  proUntil: null,
  trialUsed: false,
  pricePerSession: 150_000,
  classLimit: 2,
  ...change,
});
export const classRoom = (id: string, change: Partial<ClassRoom> = {}): ClassRoom => ({
  id,
  name: 'Lớp ' + id,
  days: ['T2'],
  time: '18:00',
  teacherId: 's1',
  teacherName: 'Giáo viên 1',
  studentCount: 1,
  ...change,
});
export const student = (id: string, change: Partial<Student> = {}): Student => ({
  id,
  name: 'HS ' + id,
  classId: 'A',
  note: '',
  discount: false,
  present: true,
  sessions: 8,
  missed: 0,
  paidSessions: 0,
  reportedSessions: 0,
  fee: 1_200_000,
  paid: 0,
  due: 1_200_000,
  status: 'UNPAID',
  ...change,
});
/** Trả lời của Keycloak. */
export const tokens = (n = 1) => ({
  access_token: 'access-' + n,
  refresh_token: 'refresh-' + n,
  expires_in: 300,
});
export const me = (role: Role) => ({
  id: 'u-' + role,
  username: role,
  fullName: role,
  role: role.toUpperCase(),
  tenantId: role === 'admin' ? null : 't1',
});

/** Máy chủ giả trên HttpTestingController. Khóa dạng "GET /students". */
export class FakeBackend {
  readonly routes: Record<string, Handler> = {
    'GET /tenant': tenant(),
    'GET /public/config': { url: KEYCLOAK, realm: 'class-admin', clientId: 'class-admin-app' },
  };
  readonly log: HttpRequest<unknown>[] = [];
  harness!: RouterTestingHarness;

  static async create(routesMap: Record<string, Handler> = {}): Promise<FakeBackend> {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    const backend = new FakeBackend();
    Object.assign(backend.routes, routesMap);
    backend.harness = await RouterTestingHarness.create();
    return backend;
  }

  get page(): HTMLElement {
    return this.harness.routeNativeElement as HTMLElement;
  }
  get url(): string {
    return TestBed.inject(Router).url;
  }

  /** Các yêu cầu đã gửi tới một đường dẫn, ví dụ "POST /classes". */
  calls(key: string): HttpRequest<unknown>[] {
    return this.log.filter((r) => keyOf(r) === key);
  }

  /** Trả lời mọi yêu cầu cho đến khi yên. */
  async settle(until: Promise<unknown> = Promise.resolve()): Promise<void> {
    const http = TestBed.inject(HttpTestingController);
    let done = false;
    void until.finally(() => (done = true));
    let quiet = 0;
    for (let i = 0; i < 200 && quiet < 3; i++) {
      await new Promise((resolve) => setTimeout(resolve));
      TestBed.tick();
      const pending = http.match(() => true);
      const moving = !!TestBed.inject(Router).currentNavigation();
      if (moving) i--;
      quiet = pending.length || !done || moving ? 0 : quiet + 1;
      for (const call of pending) {
        this.log.push(call.request);
        const key = keyOf(call.request);
        if (!(key in this.routes)) throw new Error('Chưa giả lập: ' + key);
        const handler = this.routes[key];
        const result = typeof handler === 'function' ? handler(call.request) : handler;
        if (result === 'offline') call.error(new ProgressEvent('error'));
        else if (result instanceof Fail) {
          call.flush({ detail: result.detail }, { status: result.status, statusText: 'Error' });
        } else call.flush((result ?? null) as object);
      }
    }
    await until;
  }

  async signIn(role: Role): Promise<void> {
    this.routes['POST /token'] = tokens();
    this.routes['GET /auth/me'] = me(role);
    sessionStorage.clear();
    localStorage.setItem(PENDING_KEY, JSON.stringify({ state: 's', verifier: 'v' }));
    await this.settle(TestBed.inject(Session).complete('code', 's'));
    this.log.length = 0;
  }

  async open(url: string): Promise<void> {
    await this.settle(this.harness.navigateByUrl(url));
  }

  button(text: string): HTMLButtonElement {
    return [...this.page.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === text,
    ) as HTMLButtonElement;
  }

  type(selector: string, value: string): void {
    const el = this.page.querySelector(selector) as HTMLInputElement;
    el.value = value;
    el.dispatchEvent(new Event('input'));
    el.dispatchEvent(new Event('change'));
  }

  submit(): Promise<void> {
    this.page.querySelector('form')!.dispatchEvent(new Event('submit'));
    return this.settle();
  }
}

/** Đường dẫn Keycloak rút gọn thành "/token", "/logout". */
const keyOf = (r: HttpRequest<unknown>) =>
  `${r.method} ${r.url.startsWith(KEYCLOAK) ? r.url.slice(r.url.lastIndexOf('/')) : r.url.slice(BASE.length).split('?')[0]}`;
