import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Browser } from '@capacitor/browser';
import { firstValueFrom } from 'rxjs';
import { Api, ApiConfig } from './api';
import { readStorage, writeStorage } from './storage';
import { Theme } from './theme';

/** Lưu tạm giữa lúc đi sang Keycloak và lúc quay lại. */
export const PENDING_KEY = 'class-admin.oidc';
/** Địa chỉ app Android nhận lại kết quả đăng nhập. */
export const NATIVE_REDIRECT = 'com.truongkinn.classadmin://auth/callback';

export interface KeycloakConfig {
  url: string;
  realm: string;
  clientId: string;
}
export interface OidcTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}
interface Pending {
  state: string;
  verifier: string;
}

/** OpenID Connect, Authorization Code + PKCE: mật khẩu chỉ được gõ trên trang của Keycloak. */
@Injectable({ providedIn: 'root' })
export class Oidc {
  private readonly http = inject(HttpClient);
  private readonly api = inject(Api);
  private readonly config = inject(ApiConfig);
  private readonly theme = inject(Theme);
  private cached?: { base: string; value: Promise<KeycloakConfig> };

  redirectUri(): string {
    return this.config.native ? NATIVE_REDIRECT : location.origin + '/auth/callback';
  }

  /** Mở trang Keycloak. action = 'UPDATE_PASSWORD' để đổi mật khẩu. */
  async begin(options: { loginHint?: string; action?: string } = {}): Promise<void> {
    const url = await this.authorizationUrl(options);
    if (this.config.native) await Browser.open({ url });
    else location.assign(url);
  }

  async authorizationUrl(options: { loginHint?: string; action?: string } = {}): Promise<string> {
    const kc = await this.keycloak();
    const pending: Pending = { state: random(), verifier: random() + random() };
    writeStorage(PENDING_KEY, JSON.stringify(pending));
    const digest = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(pending.verifier),
    );
    // Trang đăng nhập dùng đúng theme, sáng/tối và ngôn ngữ đang chọn trong app.
    const look = this.theme.saved();
    let params = new HttpParams()
      .set('client_id', kc.clientId)
      .set('response_type', 'code')
      .set('scope', 'openid')
      .set('redirect_uri', this.redirectUri())
      .set('state', pending.state)
      .set('code_challenge', base64Url(new Uint8Array(digest)))
      .set('code_challenge_method', 'S256')
      .set('ui_locales', look.lang)
      .set('ca_theme', look.theme)
      .set('ca_mode', look.mode);
    if (options.loginHint) params = params.set('login_hint', options.loginHint);
    if (options.action) params = params.set('kc_action', options.action);
    return `${this.endpoint(kc, 'auth')}?${params.toString()}`;
  }

  /** null khi state không khớp: kết quả không phải của lần đăng nhập app vừa mở. */
  async exchange(code: string, state: string): Promise<OidcTokens | null> {
    let pending: Pending | null = null;
    try {
      pending = JSON.parse(readStorage(PENDING_KEY) ?? 'null') as Pending | null;
    } catch {
      pending = null;
    }
    if (!pending || pending.state !== state) return null;
    writeStorage(PENDING_KEY, null);
    return this.token({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.redirectUri(),
      code_verifier: pending.verifier,
    });
  }

  refresh(refreshToken: string): Promise<OidcTokens> {
    return this.token({ grant_type: 'refresh_token', refresh_token: refreshToken });
  }

  /** Kết thúc phiên đăng nhập bên Keycloak. */
  async end(refreshToken: string): Promise<void> {
    const kc = await this.keycloak();
    await this.post(this.endpoint(kc, 'logout'), {
      client_id: kc.clientId,
      refresh_token: refreshToken,
    });
  }

  private async token(fields: Record<string, string>): Promise<OidcTokens> {
    const kc = await this.keycloak();
    return this.post<OidcTokens>(this.endpoint(kc, 'token'), { client_id: kc.clientId, ...fields });
  }

  private post<T>(url: string, fields: Record<string, string>): Promise<T> {
    return firstValueFrom(
      this.http.post<T>(url, new HttpParams({ fromObject: fields }).toString(), {
        headers: new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' }),
      }),
    );
  }

  /** Địa chỉ Keycloak do máy chủ API cho biết. */
  private keycloak(): Promise<KeycloakConfig> {
    const base = this.config.base();
    if (this.cached?.base !== base) {
      const value = this.api.get<KeycloakConfig>('/public/config');
      this.cached = { base, value };
      value.catch(() => (this.cached = undefined));
    }
    return this.cached.value;
  }

  private endpoint(kc: KeycloakConfig, name: string): string {
    return `${kc.url}/realms/${kc.realm}/protocol/openid-connect/${name}`;
  }
}

const base64Url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

const random = (): string => base64Url(crypto.getRandomValues(new Uint8Array(32)));
