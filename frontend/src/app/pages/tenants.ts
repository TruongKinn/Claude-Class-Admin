import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore, PLANS, Tenant } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-tenants',
  imports: [PageHeader, RouterLink, TPipe],
  template: `
    <app-page-header
      heading="Trung tâm"
      [sub]="'{n} khách thuê' | t: { n: center.tenants().length }"
    >
      <a class="btn primary" routerLink="/admin/tenants/new">{{ '+ Đăng ký trung tâm' | t }}</a>
    </app-page-header>
    <section class="card list">
      @for (tenant of center.tenants(); track tenant.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ tenant.name | t }}</h2>
            <p class="sub">{{ 'Gói {name}' | t: { name: (plans[tenant.plan].name | t) } }}</p>
          </div>
          <span class="tag" [class.good]="tenant.active" [class.bad]="!tenant.active">
            {{ (tenant.active ? 'Hoạt động' : 'Đã khóa') | t }}
          </span>
          <div class="actions">
            <button
              type="button"
              class="btn primary"
              [attr.aria-label]="('Đổi gói' | t) + ' ' + tenant.name"
              (click)="changePlan(tenant)"
            >
              {{ 'Đổi gói' | t }}
            </button>
            <button
              type="button"
              class="btn"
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
  protected readonly plans = PLANS;

  protected changePlan(tenant: Tenant): void {
    this.center.updateTenant(tenant.id, { plan: tenant.plan === 0 ? 1 : 0 });
    this.toast.show('Đã đổi gói.');
  }

  protected toggle(tenant: Tenant): void {
    this.center.updateTenant(tenant.id, { active: !tenant.active });
    this.toast.show('Đã cập nhật.');
  }
}
