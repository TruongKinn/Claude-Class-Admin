import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Student, formatMoney } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { Icon } from '../shared/icon';
import { PageHeader } from '../shared/page-header';
import { OWNER_TABLE } from './owner-table';

@Component({
  selector: 'app-collect',
  imports: [RouterLink, PageHeader, Icon, TPipe],
  template: `
    <app-page-header heading="Thu học phí" sub="Nhắc một chạm, tiền về tự đánh dấu" />
    <div class="stack">
      <section class="hero">
        <p class="label">{{ 'Còn phải thu' | t }}</p>
        <p class="amount">{{ money(store.outstanding()) }}</p>
        <p>
          @if (unpaid().length) {
            {{ 'Từ {n} phụ huynh' | t: { n: unpaid().length } }}
          } @else {
            {{ 'Đã thu đủ tháng này' | t }}
          }
        </p>
        @if (unpaid().length) {
          <div class="actions">
            @if (center.pro()) {
              <button type="button" class="btn accent" (click)="remindAll()">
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
            <p class="sub">{{ money(store.dueOf(s)) }}, {{ 'hạn ngày {d}' | t: { d: due } }}</p>
            <span class="mark"
              ><span class="tag bad">{{ 'Chưa thu' | t }}</span></span
            >
            <div class="actions">
              @if (center.pro()) {
                <button
                  type="button"
                  class="btn primary"
                  [attr.aria-label]="'Giả lập tiền về của {n}' | t: { n: s.name }"
                  (click)="receive(s)"
                >
                  {{ 'Giả lập tiền về' | t }}
                </button>
              } @else {
                <a
                  class="btn primary"
                  routerLink="/owner/plan"
                  [attr.aria-label]="'Giả lập tiền về của {n} (Pro)' | t: { n: s.name }"
                  >{{ 'Giả lập tiền về (Pro)' | t }}</a
                >
              }
            </div>
          </div>
        }
        @for (s of paid(); track s.id) {
          <div class="row">
            <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
            <h2 class="name">{{ s.name }}</h2>
            <p class="sub">{{ money(store.feeOf(s)) }}</p>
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
  protected readonly center = inject(CenterStore);
  private readonly teaching = inject(TeachingStore);
  private readonly i18n = inject(I18n);
  private readonly toast = inject(Toast);
  protected readonly money = formatMoney;
  /** Hạn đóng: mồng 5 tháng sau. */
  protected readonly due = '05/' + String(((new Date().getMonth() + 1) % 12) + 1).padStart(2, '0');

  protected readonly unpaid = computed(() =>
    this.store.students().filter((s) => this.store.dueOf(s) > 0),
  );
  protected readonly paid = computed(() =>
    this.store.students().filter((s) => s.sessions > 0 && this.store.dueOf(s) === 0),
  );

  protected remindAll(): void {
    const count = this.unpaid().length;
    this.teaching.notify(`Nhắc đóng học phí tháng ${new Date().getMonth() + 1}.`);
    this.toast.show(this.i18n.t('Đã nhắc {n} phụ huynh (giả lập).', { n: count }));
  }

  protected receive(student: Student): void {
    const amount = this.store.confirmPayment(student.id);
    this.toast.show(
      this.i18n.t('Nhận {m} từ phụ huynh {n}. Đã tự đóng dấu.', {
        m: formatMoney(amount),
        n: student.name,
      }),
    );
  }
}
