import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Api } from './core/api';
import { TPipe } from './core/i18n/i18n';
import { Theme } from './core/theme';
import { listenForLogin } from './core/native';
import { Toast } from './core/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TPipe],
  template: `
    @if (api.pending()) {
      <div class="loading" role="status">{{ 'Đang tải…' | t }}</div>
    }
    <router-outlet />
    <div class="toast-area" role="status">
      @if (toast.message(); as message) {
        <div class="toast">
          <span>{{ message | t }}</span>
          <button type="button" (click)="toast.close()">{{ 'Đóng' | t }}</button>
        </div>
      }
    </div>
  `,
  styles: `
    .loading {
      position: fixed;
      top: env(safe-area-inset-top);
      left: 50%;
      transform: translateX(-50%);
      z-index: 20;
      padding: 2px 14px;
      border-radius: 0 0 10px 10px;
      background: var(--pri);
      color: var(--on-pri);
      font-size: 12px;
      font-weight: 700;
      pointer-events: none;
    }
    .toast-area {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 10;
    }
    .toast {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 280px;
      padding: 6px 8px 6px 16px;
      border-radius: 14px;
      background: var(--text);
      color: var(--bg);
      font-size: 13px;
    }
    .toast span {
      flex: 1;
    }
    .toast button {
      min-height: 44px;
      padding: 0 12px;
      border: 0;
      background: transparent;
      color: inherit;
      font-weight: 700;
    }
    @media (max-width: 860px) {
      .toast-area {
        left: 16px;
        right: 16px;
        bottom: 80px;
      }
    }
  `,
})
export class App {
  protected readonly toast = inject(Toast);
  protected readonly api = inject(Api);

  constructor() {
    inject(Theme); // Khởi tạo sớm để áp theme cho cả trang chọn vai.
    listenForLogin(inject(Router));
  }
}
