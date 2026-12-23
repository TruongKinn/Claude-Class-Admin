import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { Qr } from '../shared/qr';

@Component({
  selector: 'app-checkout',
  imports: [PageHeader, Qr, TPipe],
  template: `
    <app-page-header
      heading="Thanh toán gói Pro"
      sub="500.000đ / tháng (giá ví dụ)"
      back="/owner/plan"
    />
    <div class="stack">
      <app-qr />
      <section class="card list">
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Chuyển khoản' | t }}</h2>
            <p class="sub">{{ 'Nội dung: PRO TRUNGTAM1' | t }}</p>
          </div>
        </div>
      </section>
      <button type="button" class="btn primary narrow" (click)="pay()">
        {{ 'Giả lập thanh toán thành công' | t }}
      </button>
    </div>
  `,
})
export class Checkout {
  private readonly center = inject(CenterStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);

  protected pay(): void {
    this.center.upgrade(true);
    this.toast.show('Đã mở gói Pro (demo).');
    this.router.navigateByUrl('/owner/plan');
  }
}
