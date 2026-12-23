import { Component, DestroyRef, computed, inject, input, linkedSignal } from '@angular/core';
import { Action } from '../core/action';
import { ApiConfig } from '../core/api';
import { TPipe } from '../core/i18n/i18n';
import { formatMoney } from '../core/models';
import { Order, PaymentStore } from '../core/payment.store';
import { Qr } from './qr';

const LABEL: Record<Order['status'], string> = {
  PENDING: 'Chờ thanh toán',
  PAID: 'Thanh toán thành công',
  FAILED: 'Thanh toán thất bại',
  EXPIRED: 'Đơn đã hết hạn',
};
export const POLL_MS = 3000;

/** Một đơn thanh toán: mã QR, liên kết cổng, và hỏi trạng thái đến khi xong. */
@Component({
  selector: 'app-payment-box',
  imports: [Qr, TPipe],
  template: `
    @let o = current();
    <section class="card box" aria-live="polite">
      <div class="head">
        <b>{{ money(o.amount) }}</b>
        <span
          class="tag"
          [class.good]="o.status === 'PAID'"
          [class.bad]="o.status === 'FAILED' || o.status === 'EXPIRED'"
          >{{ label[o.status] | t }}</span
        >
      </div>
      @if (o.status === 'PENDING') {
        <app-qr [value]="o.qrContent" />
        <p class="sub">{{ 'Quét mã để thanh toán, trang tự cập nhật khi có kết quả.' | t }}</p>
        <div class="actions">
          <!-- Cổng giả lập trả payUrl là trang kết quả của chính app, chỉ cần nút giả lập. -->
          @if (o.provider === 'sandbox') {
            <button type="button" class="btn" [disabled]="action.busy()" (click)="simulate()">
              {{ 'Giả lập thanh toán' | t }}
            </button>
          } @else if (o.payUrl) {
            <a class="btn primary" [href]="o.payUrl" [attr.target]="native ? '_blank' : null">{{
              'Mở trang thanh toán' | t
            }}</a>
          }
        </div>
      }
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    .box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      text-align: center;
    }
    .head {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 22px;
    }
    .actions {
      justify-content: center;
    }
  `,
})
export class PaymentBox {
  private readonly payments = inject(PaymentStore);
  protected readonly native = inject(ApiConfig).native;
  readonly order = input.required<Order>();
  protected readonly label = LABEL;
  protected readonly money = formatMoney;
  protected readonly action = new Action();
  protected readonly current = linkedSignal(() => this.order());
  private readonly pending = computed(() => this.current().status === 'PENDING');
  private polling = false;

  constructor() {
    const timer = setInterval(() => void this.poll(), POLL_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected async simulate(): Promise<void> {
    await this.action.run(async () =>
      this.accept(await this.payments.sandboxComplete(this.current().id, true)),
    );
  }

  private async poll(): Promise<void> {
    if (this.polling || !this.pending()) return;
    this.polling = true;
    try {
      this.accept(await this.payments.get(this.current().id, true));
    } catch {
      // Thử lại ở nhịp sau.
    } finally {
      this.polling = false;
    }
  }

  private accept(order: Order): void {
    if (this.pending() && order.id === this.current().id) this.current.set(order);
  }
}
