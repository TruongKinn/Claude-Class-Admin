import { Action } from '../core/action';
import { Component, inject } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import { PAYMENT_LABEL, PAYMENT_TONE, PaymentStatus, currentMonth, formatMoney } from '../core/models';
import { Bill, CenterStore } from '../core/center.store';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-bills',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Hóa đơn" [sub]="'Tháng {n}' | t: { n: month }">
      <button type="button" class="btn primary" [disabled]="action.busy()" (click)="send()">
        {{ 'Gửi hóa đơn cho phụ huynh' | t }}
      </button>
    </app-page-header>
    <section class="card list">
      @for (b of center.bills.value(); track b.studentId) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ b.code + ', ' + b.name }}</h2>
            <p class="sub">
              {{ money(b.amount) }}
              @if (b.discount) {
                {{ '(đã giảm 10%)' | t }}
              }
            </p>
          </div>
          <span class="tag {{ tone[status(b)] }}">{{ label[status(b)] | t }}</span>
          @if (status(b) !== 'paid') {
            <div class="actions">
              <button
                type="button"
                class="btn primary"
                [disabled]="action.busy()"
                [attr.aria-label]="((b.discount ? 'Bỏ giảm giá' : 'Giảm 10%') | t) + ': ' + b.name"
                (click)="toggle(b)"
              >
                {{ (b.discount ? 'Bỏ giảm giá' : 'Giảm 10%') | t }}
              </button>
            </div>
          }
        </div>
      }
    </section>
  `,
})
export class Bills {
  protected readonly center = inject(CenterStore);
  private readonly school = inject(SchoolStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly money = formatMoney;
  protected readonly label = PAYMENT_LABEL;
  protected readonly tone = PAYMENT_TONE;
  protected readonly month = currentMonth();

  constructor() {
    void this.center.bills.reload();
  }

  protected status(bill: Bill): PaymentStatus {
    return bill.status.toLowerCase() as PaymentStatus;
  }

  protected async toggle(bill: Bill): Promise<void> {
    const done = await this.action.run(async () => {
      await this.school.toggleDiscount(bill.studentId);
      await this.center.bills.refresh();
    });
    if (done) this.toast.show(this.i18n.t('Đã cập nhật hóa đơn.'));
  }

  protected async send(): Promise<void> {
    await this.action.run(async () => {
      await this.center.sendBills();
      this.toast.show(this.i18n.t('Đã gửi hóa đơn.'));
    });
  }
}
