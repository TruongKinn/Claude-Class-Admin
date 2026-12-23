import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore, PLANS } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-admin-home',
  imports: [PageHeader, RouterLink, TPipe],
  template: `
    <app-page-header heading="Nền tảng" sub="Giá gói là giá ví dụ" />
    <div class="stack">
      <section class="card stats">
        <div>
          <b>{{ center.tenants().length }}</b><span>{{ 'Trung tâm' | t }}</span>
        </div>
        <div>
          <b>{{ active().length }}</b><span>{{ 'Hoạt động' | t }}</span>
        </div>
        <div>
          <b>{{ fees() / 1000 }}k</b><span>{{ 'Phí / tháng' | t }}</span>
        </div>
      </section>
      <section class="card list">
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Trung tâm' | t }}</h2>
            <p class="sub">{{ 'Thêm, khóa, đổi gói' | t }}</p>
          </div>
          <div class="actions">
            <a
              class="btn primary"
              routerLink="/admin/tenants"
              [attr.aria-label]="('Mở' | t) + ' ' + ('Trung tâm' | t)"
              >{{ 'Mở' | t }}</a
            >
          </div>
        </div>
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Thu phí thuê bao' | t }}</h2>
            <p class="sub">{{ 'Theo dõi thanh toán' | t }}</p>
          </div>
          <div class="actions">
            <a
              class="btn primary"
              routerLink="/admin/subs"
              [attr.aria-label]="('Mở' | t) + ' ' + ('Thu phí thuê bao' | t)"
              >{{ 'Mở' | t }}</a
            >
          </div>
        </div>
      </section>
    </div>
  `,
})
export class AdminHome {
  protected readonly center = inject(CenterStore);
  protected readonly active = computed(() => this.center.tenants().filter((t) => t.active));
  /** Phí tháng tính trên các trung tâm đang hoạt động. */
  protected readonly fees = computed(() =>
    this.active().reduce((sum, t) => sum + PLANS[t.plan].price, 0),
  );
}
