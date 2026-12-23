import { Action } from '../core/action';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore, TenantRow } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-tenants',
  imports: [PageHeader, RouterLink, TPipe],
  template: `
    <app-page-header
      heading="Trung tâm"
      [sub]="'{n} khách thuê' | t: { n: center.tenants.value().length }"
    >
      <a class="btn primary" routerLink="/admin/tenants/new">{{ '+ Đăng ký trung tâm' | t }}</a>
    </app-page-header>
    <section class="card list">
      @for (tenant of center.tenants.value(); track tenant.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ tenant.name | t }}</h2>
            <p class="sub">{{ 'Gói {name}' | t: { name: ((tenant.plan === 'PRO' ? 'Pro' : 'Miễn phí') | t) } }}</p>
          </div>
          <span class="tag" [class.good]="tenant.active" [class.bad]="!tenant.active">
            {{ (tenant.active ? 'Hoạt động' : 'Đã khóa') | t }}
          </span>
          <div class="actions">
            <button
              type="button"
              class="btn primary"
              [disabled]="action.busy()"
              [attr.aria-label]="('Đổi gói' | t) + ' ' + tenant.name"
              (click)="changePlan(tenant)"
            >
              {{ 'Đổi gói' | t }}
            </button>
            <button
              type="button"
              class="btn"
              [disabled]="action.busy()"
              [attr.aria-label]="((tenant.active ? 'Tạm khóa' : 'Mở khóa') | t) + ' ' + tenant.name"
              (click)="toggle(tenant)"
            >
              {{ (tenant.active ? 'Tạm khóa' : 'Mở khóa') | t }}
            </button>
          </div>
        </div>
      }
    </section>
  `,
})
export class Tenants {
  protected readonly center = inject(CenterStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();

  constructor() {
    void this.center.tenants.reload();
  }

  protected async changePlan(tenant: TenantRow): Promise<void> {
    const plan = tenant.plan === 'PRO' ? 'FREE' : 'PRO';
    if (await this.action.run(() => this.center.updateTenant(tenant.id, { plan }))) {
      this.toast.show(this.i18n.t('Đã đổi gói.'));
    }
  }

  protected async toggle(tenant: TenantRow): Promise<void> {
    const active = !tenant.active;
    if (await this.action.run(() => this.center.updateTenant(tenant.id, { active }))) {
      this.toast.show(this.i18n.t('Đã cập nhật.'));
    }
  }
}
