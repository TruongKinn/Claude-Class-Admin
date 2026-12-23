import { TenantStore } from '../core/tenant.store';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';
import { Icon } from '../shared/icon';
import { PageHeader } from '../shared/page-header';
import { OWNER_TABLE } from './owner-table';

@Component({
  selector: 'app-risk',
  imports: [RouterLink, PageHeader, Icon, TPipe],
  template: `
    <app-page-header heading="Sắp nghỉ học?" sub="Gọi sớm để giữ học sinh" />
    <div class="stack">
      <section class="card list table">
        @for (s of store.risk.value(); track s.studentId) {
          <div class="row">
            @if (s.name) {
              <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
              <h2 class="name">{{ s.name }}</h2>
              <p class="sub">
                @if (s.missed) {
                  {{ 'Đã vắng {n} buổi' | t: { n: s.missed } }}
                } @else {
                  {{ 'Vắng hôm nay' | t }}
                }
                @if (s.unpaid) {
                  , {{ 'chưa đóng học phí' | t }}
                }
              </p>
            } @else {
              <h2 class="name">{{ 'Học sinh thứ {n}' | t: { n: $index + 1 } }}</h2>
              <p class="sub">{{ 'Tên và lý do có trong gói Pro' | t }}</p>
            }
            <span class="mark"
              ><span class="tag">{{ (s.level === 'HIGH' ? 'Cao' : 'Vừa') | t }}</span></span
            >
            @if (s.name) {
              <div class="actions">
                <a
                  class="btn primary"
                  [routerLink]="['/students', s.studentId]"
                  [attr.aria-label]="'Hồ sơ của {n}' | t: { n: s.name }"
                  >{{ 'Hồ sơ' | t }}</a
                >
              </div>
            }
          </div>
        } @empty {
          <p class="row sub">
            {{ (store.risk.loading() ? 'Đang tải…' : 'Chưa có học sinh nào cần chú ý.') | t }}
          </p>
        }
      </section>
      @if (!tenant.pro()) {
        <a class="btn primary" routerLink="/owner/plan"
          ><app-icon name="lock" [size]="16" />&nbsp;{{ 'Mở danh sách với gói Pro (Pro)' | t }}</a
        >
      }
    </div>
  `,
  styles: OWNER_TABLE,
})
export class Risk {
  protected readonly store = inject(SchoolStore);
  protected readonly tenant = inject(TenantStore);

  constructor() {
    void this.store.risk.reload();
  }
}
