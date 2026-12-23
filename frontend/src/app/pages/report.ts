import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Student, formatMoney } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { OWNER_TABLE } from './owner-table';

const millions = (value: number) => (value / 1e6).toLocaleString('vi-VN') + 'tr';

@Component({
  selector: 'app-report',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    <app-page-header heading="Báo cáo" sub="Số liệu tính từ dữ liệu demo">
      <button type="button" class="btn primary" (click)="export()">{{ 'Xuất Excel' | t }}</button>
    </app-page-header>
    <div class="stack">
      <section class="card stats">
        <div>
          <b>{{ total() }}</b><span>{{ 'Phải thu' | t }}</span>
        </div>
        <div>
          <b>{{ collected() }}</b><span>{{ 'Đã thu' | t }}</span>
        </div>
        <div>
          <b>{{ owing() }}</b><span>{{ 'Còn nợ' | t }}</span>
        </div>
      </section>
      <section class="card list table">
        @for (r of rows(); track r.id) {
          <div class="row">
            <h2 class="name">{{ r.name | t }}</h2>
            <p class="sub">{{ 'Đã thu {a} / {b}' | t: { a: r.paid, b: r.total } }}</p>
            <div class="actions">
              <a
                class="btn primary"
                [routerLink]="['/owner/classes', r.id]"
                [attr.aria-label]="'Xem lớp {n}' | t: { n: r.name }"
                >{{ 'Xem lớp' | t }}</a
              >
            </div>
          </div>
        }
      </section>
    </div>
  `,
  styles: OWNER_TABLE,
})
export class Report {
  private readonly store = inject(SchoolStore);
  private readonly i18n = inject(I18n);
  private readonly toast = inject(Toast);

  private readonly sum = (list: Student[], amount: (s: Student) => number) =>
    list.reduce((total, s) => total + amount(s), 0);

  protected readonly total = computed(() =>
    millions(this.sum(this.store.students(), (s) => this.store.feeOf(s))),
  );
  protected readonly collected = computed(() => millions(this.store.collected()));
  protected readonly owing = computed(
    () => this.store.students().filter((s) => this.store.dueOf(s) > 0).length,
  );
  protected readonly rows = computed(() =>
    this.store.classes().map((c) => {
      const list = this.store.studentsOf(c.id);
      return {
        id: c.id,
        name: c.name,
        paid: formatMoney(this.sum(list, (s) => this.store.feeOf(s) - this.store.dueOf(s))),
        total: formatMoney(this.sum(list, (s) => this.store.feeOf(s))),
      };
    }),
  );

  protected export(): void {
    this.toast.show(this.i18n.t('Bản demo: chưa xuất tệp thật.'));
  }
}
