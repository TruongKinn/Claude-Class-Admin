import { Component, computed, inject, signal } from '@angular/core';
import {
  PAYMENT_LABEL,
  PAYMENT_TONE,
  PaymentStatus,
  paymentStatus,
  Student,
  formatMoney,
} from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

type Filter = 'all' | PaymentStatus;

@Component({
  selector: 'app-fees',
  imports: [PageHeader],
  template: `
    <app-page-header
      heading="Học phí"
      [sub]="
        'Tháng ' + month + ', ' + money(store.pricePerSession()) + ' / buổi, tính cả buổi vắng'
      "
    />
    <div class="stack">
      <section class="hero">
        <p>Còn phải thu</p>
        <p class="amount">{{ money(store.outstanding()) }}</p>
        <p>Đã thu {{ money(store.collected()) }}</p>
      </section>
      <div class="actions" role="group" aria-label="Lọc theo trạng thái">
        @for (f of filters; track f.id) {
          <button
            type="button"
            class="pill"
            [attr.aria-pressed]="filter() === f.id"
            (click)="filter.set(f.id)"
          >
            {{ f.name }}
          </button>
        }
      </div>
      <section class="card list">
        @for (s of shown(); track s.id) {
          <div class="row">
            <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
            <div class="info">
              <h2 class="name">{{ s.name }}</h2>
              <p class="sub">
                {{ store.classById(s.classId)?.name }}, {{ s.sessions }} buổi,
                {{
                  money(store.feeOf(s)) +
                    (s.receipts.length && store.dueOf(s) ? ', còn nợ ' + money(store.dueOf(s)) : '')
                }}
              </p>
            </div>
            <span class="tag {{ tone[status(s)] }}">{{ label[status(s)] }}</span>
            <div class="actions">
              @if (status(s) === 'paid') {
                <button
                  type="button"
                  class="btn"
                  [attr.aria-label]="'Hoàn tác khoản thu của ' + s.name"
                  (click)="undo(s)"
                >
                  Hoàn tác
                </button>
              } @else if (status(s) !== 'none') {
                <button
                  type="button"
                  class="btn primary"
                  [attr.aria-label]="'Xác nhận đã thu của ' + s.name"
                  (click)="confirm(s)"
                >
                  Xác nhận đã thu
                </button>
              }
            </div>
          </div>
        } @empty {
          <p class="row sub">Không có học sinh nào ở trạng thái này.</p>
        }
      </section>
    </div>
  `,
  styles: '.amount { font-size: 30px; font-weight: 800; line-height: 1.3; }',
})
export class Fees {
  protected readonly store = inject(SchoolStore);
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

  protected confirm(student: Student): void {
    const amount = this.store.confirmPayment(student.id);
    this.toast.show(`Đã thu ${formatMoney(amount)} của ${student.name}.`);
  }

  protected undo(student: Student): void {
    this.store.undoPayment(student.id);
    this.toast.show(`Đã bỏ lần thu gần nhất của ${student.name}.`);
  }
}
