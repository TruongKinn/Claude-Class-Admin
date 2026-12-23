import { Component } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';

/** Mã QR giả lập (không quét được), đặt trong một thẻ. Dùng: <app-qr />. */
@Component({
  selector: 'app-qr',
  imports: [TPipe],
  template: `
    <svg
      role="img"
      [attr.aria-label]="'Mã QR mẫu, không quét được' | t"
      width="160"
      height="160"
      viewBox="-0.5 -0.5 10 10"
    >
      <path
        d="M0 0h3v3H0zM6 0h3v3H6zM0 6h3v3H0zM4 0h1v2H4zM3 4h2v1H3zM6 4h1v2H6zM8 5h1v2H8zM4 6h1v3H4zM6 7h2v1H6zM1 4h1v1H1z"
      />
    </svg>
    <p class="sub">{{ 'Mã QR mẫu' | t }}</p>
  `,
  styles: `
    :host {
      align-self: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding: 16px;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--r);
    }
    /* Mã luôn đen trên trắng để giống mã in. */
    svg {
      background: #fff;
      fill: #111;
    }
  `,
})
export class Qr {}
