import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { Order, PaymentStore } from '../core/payment.store';
import { Session, homeOf } from '../core/session';
import { PageHeader } from '../shared/page-header';
import { PaymentBox } from '../shared/payment-box';

/** vnp_TxnRef là mã đơn bỏ gạch; ghép lại thành UUID. */
const uuid = (ref: string | null): string | null =>
  ref && /^[0-9a-f]{32}$/i.test(ref)
    ? ref.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-')
    : ref;

/**
 * Trang cổng thanh toán quay về. Tham số trên địa chỉ chỉ để tìm đơn; trạng thái luôn hỏi máy chủ.
 * Cổng giả lập thì hoàn tất bằng nút trên đơn; VNPay chỉ đọc, không tự xác nhận.
 */
@Component({
  selector: 'app-payment-result',
  imports: [PageHeader, PaymentBox, RouterLink, TPipe],
  template: `
    <app-page-header heading="Kết quả thanh toán" />
    <div class="stack narrow">
      @if (order(); as o) {
        <app-payment-box [order]="o" />
      } @else {
        <p class="sub">{{ (loading() ? 'Đang tải…' : 'Không tìm thấy đơn thanh toán.') | t }}</p>
      }
      <a class="btn primary" [routerLink]="back()">{{ 'Về trang chính' | t }}</a>
    </div>
  `,
})
export class PaymentResult {
  private readonly payments = inject(PaymentStore);
  private readonly session = inject(Session);
  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly back = computed(() => {
    const role = this.session.role();
    if (role === 'owner') return '/owner/plan';
    if (role === 'parent') return '/parent/fee';
    return role ? homeOf(role) : '/login';
  });

  constructor() {
    const query = inject(ActivatedRoute).snapshot.queryParamMap;
    const id =
      query.get('orderId') ?? uuid(query.get('vnp_TxnRef')) ?? this.payments.lastOrderId();
    void this.load(id);
  }

  private async load(id: string | null): Promise<void> {
    if (id) {
      try {
        this.order.set(await this.payments.get(id, true));
      } catch {
        // Hiện "không tìm thấy".
      }
    }
    this.loading.set(false);
  }
}
