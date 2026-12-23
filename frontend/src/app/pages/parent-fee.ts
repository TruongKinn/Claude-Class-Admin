import { Component, computed, inject } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import {
  DEMO_STUDENT_ID,
  PAYMENT_LABEL,
  PAYMENT_TONE,
  formatMoney,
  paymentStatus,
} from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { Qr } from '../shared/qr';

/** Bỏ dấu, viết hoa để làm nội dung chuyển khoản. */
const plain = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'D').toUpperCase();

@Component({
  selector: 'app-parent-fee',
  imports: [PageHeader, Qr, TPipe],
  template: `
    @if (student(); as s) {
      <app-page-header heading="Học phí" [sub]="summary()">
        @if (status() === 'unpaid') {
          <button type="button" class="btn primary wide" (click)="report()">
            {{ 'Tôi đã chuyển khoản' | t }}
          </button>
        }
      </app-page-header>
      <div class="stack">
        <section class="card list">
          <div class="row">
            <div class="info">
              <h2 class="name">{{ 'Trạng thái' | t }}</h2>
              <p class="sub">{{ 'Nội dung chuyển khoản: {code}' | t: { code: code() } }}</p>
              @if (partial()) {
                <p class="sub">{{ 'Còn phải đóng: {money}' | t: { money: due() } }}</p>
              }
            </div>
            <span class="tag" [class]="tone()">{{ label() | t }}</span>
          </div>
        </section>
        @if (status() === 'unpaid') {
          <app-qr />
          <button type="button" class="btn primary narrowOnly" (click)="report()">
            {{ 'Tôi đã chuyển khoản' | t }}
          </button>
        }
      </div>
    }
  `,
  styles: `
    .narrowOnly {
      display: none;
      min-height: 52px;
      font-size: 15px;
    }
    @media (max-width: 860px) {
      .wide {
        display: none;
      }
      .narrowOnly {
        display: inline-flex;
      }
    }
  `,
})
export class ParentFee {
  private readonly school = inject(SchoolStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);

  protected readonly student = computed(() =>
    this.school.students().find((s) => s.id === DEMO_STUDENT_ID),
  );
  protected readonly status = computed(() => {
    const s = this.student();
    return s ? paymentStatus(s) : 'none';
  });
  protected readonly label = computed(() => PAYMENT_LABEL[this.status()]);
  protected readonly tone = computed(() => PAYMENT_TONE[this.status()]);
  protected readonly due = computed(() => {
    const s = this.student();
    return s ? formatMoney(this.school.dueOf(s)) : '';
  });
  /** Đã đóng một phần: số còn nợ khác tổng học phí. */
  protected readonly partial = computed(() => {
    const s = this.student();
    if (!s) return false;
    const due = this.school.dueOf(s);
    return due > 0 && due < this.school.feeOf(s);
  });
  protected readonly code = computed(() => {
    const s = this.student();
    if (!s) return '';
    const cls = this.school.classById(s.classId)?.name ?? '';
    const group = (cls.match(/\d+/)?.[0] ?? '') + (cls.trim().split(' ').pop() ?? '');
    return `HP12 ${plain(s.name)} ${plain(group)}`;
  });

  protected summary(): string {
    const s = this.student();
    if (!s) return '';
    return this.i18n.t('{n} buổi, {money}', {
      n: s.sessions,
      money: formatMoney(this.school.feeOf(s)),
    });
  }

  protected report(): void {
    this.school.reportPayment(DEMO_STUDENT_ID);
    this.toast.show(this.i18n.t('Đã báo chủ lớp, chờ xác nhận.'));
  }
}
