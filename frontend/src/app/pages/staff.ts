import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore, Staff } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-staff',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    <app-page-header heading="Nhân sự" [sub]="'{n} người' | t: { n: center.staff().length }">
      <a class="btn primary" routerLink="/owner/staff/new">{{ '+ Thêm giáo viên' | t }}</a>
    </app-page-header>
    <section class="card list">
      @for (p of center.staff(); track p.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ p.name }}</h2>
            <p class="sub">{{ p.job | t }}</p>
          </div>
          <div class="actions">
            <button
              type="button"
              class="btn primary"
              [attr.aria-label]="('Xóa' | t) + ' ' + p.name"
              (click)="remove(p)"
            >
              {{ 'Xóa' | t }}
            </button>
          </div>
        </div>
      } @empty {
        <p class="row sub">{{ 'Chưa có giáo viên nào.' | t }}</p>
      }
    </section>
  `,
})
export class StaffList {
  protected readonly center = inject(CenterStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);

  protected remove(person: Staff): void {
    this.center.removeStaff(person.id);
    this.toast.show(this.i18n.t('Đã xóa (demo).'));
  }
}
