import { Component, inject, signal } from '@angular/core';
import { Action } from '../core/action';
import { PRO_PRICE } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { formatMoney } from '../core/models';
import { Order, PaymentStore } from '../core/payment.store';
import { PageHeader } from '../shared/page-header';
import { PaymentBox } from '../shared/payment-box';

@Component({
  selector: 'app-checkout',
  imports: [PageHeader, PaymentBox, TPipe],
  template: `
    <app-page-header
      heading="Thanh toán gói Pro"
      [sub]="'{m} / tháng' | t: { m: money(price) }"
      back="/owner/plan"
    />
    <div class="stack narrow">
      @if (order(); as o) {
        <app-payment-box [order]="o" />
      }
      <button type="button" class="btn primary" [disabled]="action.busy()" (click)="pay()">
        {{ (order() ? 'Tạo lại mã thanh toán' : 'Tạo mã thanh toán') | t }}
      </button>
    </div>
  `,
})
export class Checkout {
  private readonly payments = inject(PaymentStore);
  protected readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly order = signal<Order | null>(null);
  protected readonly price = PRO_PRICE;
  protected readonly money = formatMoney;

  protected async pay(): Promise<void> {
    await this.action.run(async () => this.order.set(await this.payments.plan()));
  }
}
