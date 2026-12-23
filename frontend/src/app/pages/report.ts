import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { formatMoney } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { PageHeader } from '../shared/page-header';
import { OWNER_TABLE } from './owner-table';

const millions = (value: number) => (value / 1e6).toLocaleString('vi-VN') + 'tr';

@Component({
  selector: 'app-report',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    <app-page-header heading="Báo cáo" sub="Số liệu tháng này" />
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

  protected readonly total = computed(() =>
    millions(this.store.revenue.value().reduce((sum, r) => sum + r.expected, 0)),
  );
  protected readonly collected = computed(() =>
    millions(this.store.revenue.value().reduce((sum, r) => sum + r.collected, 0)),
  );
  protected readonly owing = computed(
    () => this.store.students.value().filter((s) => s.due > 0).length,
  );
  protected readonly rows = computed(() =>
    this.store.revenue.value().map((r) => ({
      id: r.classId,
      name: r.className,
      paid: formatMoney(r.collected),
      total: formatMoney(r.expected),
    })),
  );

  constructor() {
    void this.store.revenue.reload();
    void this.store.students.reload();
  }
}
