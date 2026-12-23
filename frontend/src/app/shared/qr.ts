import { Component, input, resource } from '@angular/core';
import { toString } from 'qrcode';
import { TPipe } from '../core/i18n/i18n';

/** Mã QR thật vẽ từ chuỗi máy chủ trả về. Dùng: <app-qr [value]="order.qrContent" />. */
@Component({
  selector: 'app-qr',
  imports: [TPipe],
  template: `
    @if (image.value(); as src) {
      <img [src]="src" width="220" height="220" [alt]="'Mã QR thanh toán' | t" />
    }
  `,
  styles: `
    :host {
      align-self: center;
      display: flex;
      justify-content: center;
      min-width: 246px;
      min-height: 246px;
      padding: 12px;
      border: 1px solid var(--line);
      border-radius: var(--r);
      /* Mã luôn đen trên trắng để máy quét đọc được. */
      background: #fff;
    }
  `,
})
export class Qr {
  readonly value = input.required<string>();
  protected readonly image = resource({
    params: () => this.value(),
    loader: async ({ params }) =>
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(await toString(params, { type: 'svg', margin: 1 })),
  });
}
