import { Component, computed, inject, signal } from '@angular/core';
import { Action } from '../core/action';
import { I18n, TPipe } from '../core/i18n/i18n';
import {
  PAYMENT_LABEL,
  PAYMENT_TONE,
  currentMonth,
  formatMoney,
  paymentStatus,
} from '../core/models';
import { Order, PaymentStore } from '../core/payment.store';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { ChildPicker } from '../shared/child-picker';
import { PageHeader } from '../shared/page-header';
import { PaymentBox } from '../shared/payment-box';

/** Bỏ dấu, viết hoa để làm nội dung chuyển khoản. */
const plain = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'D').toUpperCase();

@Component({
  selector: 'app-parent-fee',
  imports: [ChildPicker, PageHeader, PaymentBox, TPipe],
  template: `
    <app-page-header heading="Học phí" [sub]="summary()" />
    <div class="stack">
      <app-child-picker />
      @if (school.child(); as s) {
        <section class="card list">
          <div class="row">
            <div class="info">
              <h2 class="name">{{ 'Trạng thái' | t }}</h2>
              <p class="sub">{{ 'Nội dung chuyển khoản: {code}' | t: { code: code() } }}</p>
              @if (partial()) {
                <p class="sub">{{ 'Còn phải đóng: {money}' | t: { money: money(s.due) } }}</p>
              }
            </div>
            <span class="tag" [class]="tone()">{{ label() | t }}</span>
          </div>
        </section>
        @if (order(); as o) {
          <app-payment-box [order]="o" />
        }
        @if (s.due > 0) {
          <div class="actions">
            <button type="button" class="btn primary" [disabled]="action.busy()" (click)="pay()">
              {{ 'Thanh toán bằng QR' | t }}
            </button>
            @if (status() === 'unpaid') {
              <button type="button" class="btn" [disabled]="action.busy()" (click)="report()">
                {{ 'Tôi đã chuyển khoản' | t }}
              </button>
            }
          </div>
        }
      }
    </div>
  `,
})
export class ParentFee {
  protected readonly school = inject(SchoolStore);
  private readonly payments = inject(PaymentStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly money = formatMoney;
  private readonly created = signal<{ studentId: string; order: Order } | null>(null);
  /** Đơn chỉ hiện đúng với con đang chọn. */
  protected readonly order = computed(() => {
    const created = this.created();
    return created && created.studentId === this.school.child()?.id ? created.order : null;
  });

  protected readonly status = computed(() => {
    const s = this.school.child();
    return s ? paymentStatus(s) : 'none';
  });
  protected readonly label = computed(() => PAYMENT_LABEL[this.status()]);
  protected readonly tone = computed(() => PAYMENT_TONE[this.status()]);
  /** Đã đóng một phần: số còn nợ khác tổng học phí. */
  protected readonly partial = computed(() => {
    const s = this.school.child();
    return !!s && s.due > 0 && s.due < s.fee;
  });
  protected readonly code = computed(() => {
    const s = this.school.child();
    if (!s) return '';
    const cls = this.school.classById(s.classId)?.name ?? '';
    const group = (cls.match(/\d+/)?.[0] ?? '') + (cls.trim().split(' ').pop() ?? '');
    return `HP${currentMonth()} ${plain(s.name)} ${plain(group)}`;
  });

  constructor() {
    void this.school.students.reload();
    void this.school.classes.reload();
  }

  protected summary(): string {
    const s = this.school.child();
    if (!s) return '';
    return this.i18n.t('{n} buổi, {money}', { n: s.sessions, money: formatMoney(s.fee) });
  }

  protected async pay(): Promise<void> {
    const studentId = this.school.child()?.id;
    if (!studentId) return;
    await this.action.run(async () =>
      this.created.set({ studentId, order: await this.payments.tuition(studentId) }),
    );
  }

  protected async report(): Promise<void> {
    const studentId = this.school.child()?.id;
    if (!studentId) return;
    if (await this.action.run(() => this.school.report(studentId))) {
      this.toast.show(this.i18n.t('Đã báo chủ lớp, chờ xác nhận.'));
    }
  }
}
