import { Component, inject } from '@angular/core';
import { CenterStore, PAY_PER_SESSION, Payroll } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { formatMoney } from '../core/models';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { ProGate } from '../shared/pro-gate';

@Component({
  selector: 'app-pay',
  imports: [PageHeader, ProGate, TPipe],
  template: `
    <app-page-header
      heading="Lương giáo viên"
      [sub]="center.pro() ? ('{x} / buổi' | t: { x: money(rate) }) : 'Cần gói Pro'"
    />
    <app-pro-gate message="Lương giáo viên chỉ có trong gói Pro.">
      <section class="card list">
        @for (p of center.payroll(); track p.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ p.name }}</h2>
              <p class="sub">
                {{ '{n} buổi, {money}' | t: { n: p.sessions, money: money(p.sessions * rate) } }}
              </p>
            </div>
            <span class="tag" [class.good]="p.paid" [class.bad]="!p.paid">{{
              (p.paid ? 'Đã trả' : 'Chưa trả') | t
            }}</span>
            @if (!p.paid) {
              <div class="actions">
                <button
                  type="button"
                  class="btn primary"
                  [attr.aria-label]="('Đánh dấu đã trả' | t) + ': ' + p.name"
                  (click)="pay(p)"
                >
                  {{ 'Đánh dấu đã trả' | t }}
                </button>
              </div>
            }
          </div>
        }
      </section>
    </app-pro-gate>
  `,
})
export class Pay {
  protected readonly center = inject(CenterStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly money = formatMoney;
  protected readonly rate = PAY_PER_SESSION;

  protected pay(item: Payroll): void {
    this.center.markPaid(item.id);
    this.toast.show(this.i18n.t('Đã ghi nhận trả lương.'));
  }
}
