import { Component, computed, inject, signal } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import {
  PAYMENT_LABEL,
  PAYMENT_TONE,
  PaymentStatus,
  Student,
  formatMoney,
  paymentStatus,
} from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { OWNER_TABLE } from './owner-table';

type Filter = 'all' | PaymentStatus;

@Component({
  selector: 'app-fees',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header
      heading="Học phí"
      [sub]="'Tháng {m}, {p} / buổi' | t: { m: month, p: money(store.pricePerSession()) }"
    />
    <div class="stack">
      <section class="card filter">
        <div>
          <h2 class="name">{{ 'Lọc danh sách' | t }}</h2>
          <p class="sub">{{ 'Đang xem: {f}' | t: { f: filterName() } }}</p>
        </div>
        <div class="actions" role="group" [attr.aria-label]="'Lọc theo trạng thái' | t">
          @for (f of filters; track f.id) {
            <button
              type="button"
              class="pill"
              [attr.aria-pressed]="filter() === f.id"
              (click)="filter.set(f.id)"
            >
              {{ f.name | t }}
            </button>
          }
        </div>
      </section>
      <section class="card list table">
        @for (s of shown(); track s.id) {
          <div class="row">
            <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
            <h2 class="name">{{ s.name }}</h2>
            <p class="sub">
              {{ store.classById(s.classId)?.name ?? '' | t }},
              {{ '{n} buổi' | t: { n: s.sessions } }}, {{ money(store.feeOf(s)) }}
              @if (s.receipts.length && store.dueOf(s)) {
                , {{ 'còn nợ {m}' | t: { m: money(store.dueOf(s)) } }}
              }
            </p>
            <span class="mark"
              ><span class="tag {{ tone[status(s)] }}">{{ label[status(s)] | t }}</span></span
            >
            <div class="actions">
              @if (status(s) === 'paid') {
                <button
                  type="button"
                  class="btn primary"
                  [attr.aria-label]="'Hoàn tác khoản thu của {n}' | t: { n: s.name }"
                  (click)="undo(s)"
                >
                  {{ 'Hoàn tác' | t }}
                </button>
              } @else if (status(s) !== 'none') {
                <button
                  type="button"
                  class="btn primary"
                  [attr.aria-label]="'Xác nhận đã thu của {n}' | t: { n: s.name }"
                  (click)="confirm(s)"
                >
                  {{ 'Xác nhận đã thu' | t }}
                </button>
                <button
                  type="button"
                  class="btn"
                  [attr.aria-label]="'Nhắc phụ huynh của {n}' | t: { n: s.name }"
                  (click)="remind(s)"
                >
                  {{ 'Nhắc phụ huynh' | t }}
                </button>
              }
            </div>
          </div>
        } @empty {
          <p class="row sub">{{ 'Không có học sinh nào ở trạng thái này.' | t }}</p>
        }
      </section>
    </div>
  `,
  styles: [
    OWNER_TABLE,
    `
      .filter {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
    `,
  ],
})
export class Fees {
  protected readonly store = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  private readonly i18n = inject(I18n);
  private readonly toast = inject(Toast);
  protected readonly money = formatMoney;
  protected readonly status = paymentStatus;
  protected readonly label = PAYMENT_LABEL;
  protected readonly tone = PAYMENT_TONE;
  protected readonly month = new Date().getMonth() + 1;
  protected readonly filters: { id: Filter; name: string }[] = [
    { id: 'all', name: 'Tất cả' },
    { id: 'unpaid', name: PAYMENT_LABEL.unpaid },
    { id: 'pending', name: PAYMENT_LABEL.pending },
    { id: 'paid', name: PAYMENT_LABEL.paid },
  ];
  protected readonly filter = signal<Filter>('all');
  protected readonly shown = computed(() => {
    const filter = this.filter();
    return this.store.students().filter((s) => filter === 'all' || paymentStatus(s) === filter);
  });

  protected filterName(): string {
    return this.i18n.t(this.filters.find((f) => f.id === this.filter())!.name).toLowerCase();
  }

  protected confirm(student: Student): void {
    const amount = this.store.confirmPayment(student.id);
    this.toast.show(
      this.i18n.t('Đã thu {m} của {n}.', { m: formatMoney(amount), n: student.name }),
    );
  }

  protected undo(student: Student): void {
    this.store.undoPayment(student.id);
    this.toast.show(this.i18n.t('Đã bỏ lần thu gần nhất của {n}.', { n: student.name }));
  }

  protected remind(student: Student): void {
    this.teaching.notify(
      `Nhắc đóng học phí của ${student.name}: ${formatMoney(this.store.dueOf(student))}`,
    );
    this.toast.show(this.i18n.t('Đã gửi nhắc (demo).'));
  }
}
