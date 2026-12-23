import { HttpClient, HttpContext, HttpContextToken, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, isDevMode, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { firstValueFrom } from 'rxjs';
import { readStorage, writeStorage } from './storage';

/** Yêu cầu không hiện Toast khi lỗi (làm mới phiên, hỏi trạng thái định kỳ). */
export const SILENT = new HttpContextToken(() => false);

const SERVER_KEY = 'class-admin.server';
/** Máy ảo hoặc điện thoại cắm USB đã chạy 'adb reverse' cho cổng 8080 và 8180. */
const DEFAULT_SERVER = 'http://localhost:8080';

/**
 * Địa chỉ máy chủ. Web khi phát triển gọi cổng 8080, bản build gọi cùng origin ('/api' sau nginx),
 * app Android dùng địa chỉ người dùng nhập.
 */
@Injectable({ providedIn: 'root' })
export class ApiConfig {
  readonly native = Capacitor.isNativePlatform();
  private readonly _server = signal(this.native ? (readStorage(SERVER_KEY) ?? DEFAULT_SERVER) : '');
  readonly server = this._server.asReadonly();
  readonly base = computed(() => {
    if (this.native) return this._server() + '/api';
    return isDevMode() ? 'http://localhost:8080/api' : '/api';
  });

  /** Trả về false khi địa chỉ không phải http(s). */
  setServer(value: string): boolean {
    const url = value
      .trim()
      .replace(/\/+$/, '')
      .replace(/\/api$/, '');
    if (!/^https?:\/\/[^\s/?#]+(\/[^\s?#]*)?$/i.test(url)) return false;
    this._server.set(url);
    writeStorage(SERVER_KEY, url);
    return true;
  }
}

export interface Options {
  silent?: boolean;
  headers?: Record<string, string>;
}

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfig);
  private readonly _pending = signal(0);
  /** Số yêu cầu đang chờ, để hiện dòng "Đang tải". */
  readonly pending = this._pending.asReadonly();

  get<T>(path: string, options?: Options): Promise<T> {
    return this.request<T>('GET', path, undefined, options);
  }

  post<T = void>(path: string, body: unknown = {}, options?: Options): Promise<T> {
    return this.request<T>('POST', path, body, options);
  }

  put<T = void>(path: string, body: unknown = {}): Promise<T> {
    return this.request<T>('PUT', path, body);
  }

  patch<T = void>(path: string, body: unknown): Promise<T> {
    return this.request<T>('PATCH', path, body);
  }

  delete(path: string): Promise<void> {
    return this.request<void>('DELETE', path);
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    options: Options = {},
  ): Promise<T> {
    const visible = !options.silent;
    if (visible) this._pending.update((n) => n + 1);
    try {
      return await firstValueFrom(
        this.http.request<T>(method, this.config.base() + path, {
          body,
          headers: new HttpHeaders(options.headers),
          context: new HttpContext().set(SILENT, !!options.silent),
        }),
      );
    } finally {
      if (visible) this._pending.update((n) => n - 1);
    }
  }
}
