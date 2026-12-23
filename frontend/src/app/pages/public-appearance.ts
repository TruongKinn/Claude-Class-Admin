import { Component } from '@angular/core';
import { AppearancePage } from './appearance';

/** Trang giao diện mở từ màn chọn vai, nằm ngoài khung menu. */
@Component({
  selector: 'app-public-appearance',
  imports: [AppearancePage],
  template: '<app-appearance />',
  styles: `
    :host {
      display: block;
      max-width: 1240px;
      margin: 0 auto;
      padding: env(safe-area-inset-top) 16px 24px;
    }
  `,
})
export class PublicAppearance {}
