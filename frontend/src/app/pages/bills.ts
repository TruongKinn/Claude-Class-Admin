import { Component, inject } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import { PAYMENT_LABEL, PAYMENT_TONE, Student, formatMoney, paymentStatus } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-bills',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Hóa đơn" [sub]="'Tháng {n}' | t: { n: month }">
      <button type="button" class="btn primary" (click)="send()">
        {{ 'Gửi hóa đơn cho phụ huynh' | t }}
      </button>
    </app-page-header>
    <section class="card list">
      @for (s of school.students(); track s.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'HĐ' + month + '-' + s.id + ', ' + s.name }}</h2>
            <p class="sub">
              {{ money(school.feeOf(s)) }}
              @if (s.discount) {
                {{ '(đã giảm 10%)' | t }}
              }
            </p>
          </div>
          <span class="tag {{ tone[status(s)] }}">{{ label[status(s)] | t }}</span>
          @if (status(s) !== 'paid') {
            <div class="actions">
              <button
                type="button"
                class="btn primary"
                [attr.aria-label]="((s.discount ? 'Bỏ giảm giá' : 'Giảm 10%') | t) + ': ' + s.name"
                (click)="toggle(s)"
              >
                {{ (s.discount ? 'Bỏ giảm giá' : 'Giảm 10%') | t }}
              </button>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class Bills {
  protected readonly school = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly money = formatMoney;
  protected readonly status = paymentStatus;
  protected readonly label = PAYMENT_LABEL;
  protected readonly tone = PAYMENT_TONE;
  protected readonly month = new Date().getMonth() + 1;

  protected toggle(student: Student): void {
    this.school.toggleDiscount(student.id);
    this.toast.show(this.i18n.t('Đã cập nhật hóa đơn.'));
  }

  protected send(): void {
    this.teaching.notify(`Đã có hóa đơn học phí tháng ${this.month}.`);
    this.toast.show(this.i18n.t('Đã gửi hóa đơn (demo).'));
  }
}
