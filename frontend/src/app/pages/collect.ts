import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Student, currentMonth, formatMoney } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { Icon } from '../shared/icon';
import { PageHeader } from '../shared/page-header';
import { OWNER_TABLE } from './owner-table';

@Component({
  selector: 'app-collect',
  imports: [RouterLink, PageHeader, Icon, TPipe],
  template: `
    <app-page-header heading="Thu học phí" sub="Thu tại lớp hoặc nhắc phụ huynh" />
    <div class="stack">
      <section class="hero">
        <p class="label">{{ 'Còn phải thu' | t }}</p>
        <p class="amount">{{ money(store.summary.value()?.outstanding ?? 0) }}</p>
        <p>
          @if (unpaid().length) {
            {{ 'Từ {n} phụ huynh' | t: { n: unpaid().length } }}
          } @else {
            {{ 'Đã thu đủ tháng này' | t }}
          }
        </p>
        @if (unpaid().length) {
          <div class="actions">
            @if (tenant.pro()) {
              <button
                type="button"
                class="btn accent"
                [disabled]="action.busy()"
                (click)="remindAll()"
              >
                {{ 'Nhắc tất cả qua Zalo' | t }}
              </button>
            } @else {
              <a class="btn accent" routerLink="/owner/plan"
                ><app-icon name="lock" [size]="16" />&nbsp;{{ 'Nhắc tất cả qua Zalo (Pro)' | t }}</a
              >
            }
          </div>
        }
      </section>
      <section class="card list table">
        @for (s of unpaid(); track s.id) {
          <div class="row">
            <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
            <h2 class="name">{{ s.name }}</h2>
            <p class="sub">{{ money(s.due) }}, {{ 'hạn ngày {d}' | t: { d: due } }}</p>
            <span class="mark"
              ><span class="tag bad">{{ 'Chưa thu' | t }}</span></span
            >
            <div class="actions">
              <button
                type="button"
                class="btn primary"
                [disabled]="action.busy()"
                [attr.aria-label]="'Đã thu của {n}' | t: { n: s.name }"
                (click)="receive(s)"
              >
                {{ 'Đã thu' | t }}
              </button>
              <button
                type="button"
                class="btn"
                [disabled]="action.busy()"
                [attr.aria-label]="'Nhắc phụ huynh của {n}' | t: { n: s.name }"
                (click)="remind(s)"
              >
                {{ 'Nhắc' | t }}
              </button>
            </div>
          </div>
        }
        @for (s of paid(); track s.id) {
          <div class="row">
            <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
            <h2 class="name">{{ s.name }}</h2>
            <p class="sub">{{ money(s.fee) }}</p>
            <span class="mark"
              ><span class="tag good">{{ 'Đã thu' | t }}</span></span
            >
          </div>
        }
      </section>
    </div>
  `,
  styles: OWNER_TABLE,
})
export class Collect {
  protected readonly store = inject(SchoolStore);
  protected readonly tenant = inject(TenantStore);
  private readonly i18n = inject(I18n);
  private readonly toast = inject(Toast);
  protected readonly action = new Action();
  protected readonly money = formatMoney;
  /** Hạn đóng: mồng 5 tháng sau. */
  protected readonly due = '05/' + String((currentMonth() % 12) + 1).padStart(2, '0');

  protected readonly unpaid = computed(() => this.store.students.value().filter((s) => s.due > 0));
  protected readonly paid = computed(() =>
    this.store.students.value().filter((s) => s.sessions > 0 && s.due === 0),
  );

  constructor() {
    void this.store.students.reload();
    void this.store.summary.reload();
  }

  protected async remindAll(): Promise<void> {
    await this.action.run(async () => {
      const { count } = await this.store.remindAll();
      this.toast.show(this.i18n.t('Đã nhắc {n} phụ huynh.', { n: count }));
    });
  }

  protected async remind(student: Student): Promise<void> {
    if (await this.action.run(() => this.store.remind(student.id))) {
      this.toast.show(this.i18n.t('Đã gửi nhắc.'));
    }
  }

  protected async receive(student: Student): Promise<void> {
    await this.action.run(async () => {
      const { amount } = await this.store.collect(student.id);
      this.toast.show(
        this.i18n.t('Đã thu {m} của {n}.', { m: formatMoney(amount), n: student.name }),
      );
    });
  }
}
