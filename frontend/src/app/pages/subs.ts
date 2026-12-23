import { Component, inject } from '@angular/core';
import { CenterStore, PLANS } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { formatMoney } from '../core/models';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-subs',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Thu phí thuê bao" sub="Tháng 12" />
    <section class="card list">
      @for (tenant of center.tenants(); track tenant.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ tenant.name | t }}</h2>
            <p class="sub">{{ money(plans[tenant.plan].price) }}</p>
          </div>
          <span class="tag" [class.good]="tenant.paid" [class.bad]="!tenant.paid">
            {{ (tenant.paid ? 'Đã đóng' : 'Chưa đóng') | t }}
          </span>
          @if (!tenant.paid) {
            <div class="actions">
              <button
                type="button"
                class="btn primary"
                [attr.aria-label]="('Xác nhận đã thu' | t) + ' ' + tenant.name"
                (click)="confirm(tenant.id)"
              >
                {{ 'Xác nhận đã thu' | t }}
              </button>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class Subs {
  protected readonly center = inject(CenterStore);
  private readonly toast = inject(Toast);
  protected readonly plans = PLANS;
  protected readonly money = formatMoney;

  protected confirm(id: string): void {
    this.center.updateTenant(id, { paid: true });
    this.toast.show('Đã ghi nhận.');
  }
}
