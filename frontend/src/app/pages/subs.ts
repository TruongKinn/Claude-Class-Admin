import { Component, inject } from '@angular/core';
import { CenterStore, PRO_PRICE } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { currentMonth, formatMoney } from '../core/models';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-subs',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Thu phí thuê bao" [sub]="'Tháng {n}' | t: { n: month }" />
    <section class="card list">
      @for (tenant of center.tenants.value(); track tenant.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ tenant.name | t }}</h2>
            <p class="sub">{{ money(tenant.plan === 'PRO' ? price : 0) }}</p>
          </div>
          <span class="tag" [class.good]="tenant.paid" [class.bad]="!tenant.paid">
            {{ (tenant.paid ? 'Đã đóng' : 'Chưa đóng') | t }}
          </span>
        </div>
      }
    </section>
  `,
})
export class Subs {
  protected readonly center = inject(CenterStore);
  protected readonly month = currentMonth();
  protected readonly price = PRO_PRICE;
  protected readonly money = formatMoney;

  constructor() {
    void this.center.tenants.reload();
  }
}
