import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { currentMonth, formatMoney } from '../core/models';
import { Theme } from '../core/theme';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { ProGate } from '../shared/pro-gate';

@Component({
  selector: 'app-cash',
  imports: [ReactiveFormsModule, PageHeader, ProGate, TPipe],
  template: `
    <app-page-header
      heading="Thu chi"
      [sub]="tenant.pro() ? ('Tháng {n}' | t: { n: month }) : 'Cần gói Pro'"
    />
    <app-pro-gate message="Thu chi chỉ có trong gói Pro.">
      <div class="stack">
        <section class="card stats">
          <div>
            <b>{{ short(center.cashflow.value()?.income ?? 0) }}</b><span>{{ 'Thu' | t }}</span>
          </div>
          <div>
            <b>{{ short(center.cashflow.value()?.expense ?? 0) }}</b><span>{{ 'Chi' | t }}</span>
          </div>
          <div>
            <b>{{ short(center.cashflow.value()?.balance ?? 0) }}</b><span>{{ 'Còn lại' | t }}</span>
          </div>
        </section>
        <form class="card grid" [formGroup]="form" (ngSubmit)="add()">
          <label class="field"
            >{{ 'Khoản chi mới' | t }}
            <input formControlName="name" [placeholder]="'Văn phòng phẩm' | t" autocomplete="off" />
          </label>
          <label class="field"
            >{{ 'Số tiền (đ)' | t }}
            <input formControlName="amount" inputmode="numeric" placeholder="200000" />
          </label>
          @if (error()) {
            <p class="error" role="alert">{{ error() | t }}</p>
          }
          <button type="submit" class="btn primary" [disabled]="action.busy()">
            {{ 'Ghi khoản chi' | t }}
          </button>
        </form>
        <section class="card list">
          @for (x of center.cashflow.value()?.expenses ?? []; track x.id) {
            <div class="row">
              <div class="info">
                <h2 class="name">{{ x.name | t }}</h2>
                <p class="sub">{{ money(x.amount) }}</p>
              </div>
            </div>
          }
        </section>
      </div>
    </app-pro-gate>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .error {
      grid-column: 1 / -1;
    }
    @media (max-width: 860px) {
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class Cash {
  protected readonly center = inject(CenterStore);
  protected readonly tenant = inject(TenantStore);
  private readonly theme = inject(Theme);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly money = formatMoney;
  protected readonly month = currentMonth();
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    amount: ['', Validators.required],
  });

  constructor() {
    effect(() => {
      if (this.tenant.pro()) void this.center.cashflow.reload();
    });
  }

  /** Số tiền rút gọn theo triệu. */
  protected short(value: number): string {
    const locale = this.theme.appearance().lang === 'en' ? 'en-US' : 'vi-VN';
    return this.i18n.t('{n}tr', { n: (value / 1e6).toLocaleString(locale) });
  }

  protected async add(): Promise<void> {
    const { name, amount } = this.form.getRawValue();
    if (this.form.invalid) {
      this.error.set('Vui lòng nhập đủ thông tin.');
    } else if (!/^\d+$/.test(amount.trim()) || Number(amount) <= 0) {
      this.error.set('Số tiền phải là số, không có dấu chấm.');
    } else {
      this.error.set('');
      if (await this.action.run(() => this.center.addExpense(name.trim(), Number(amount)))) {
        this.form.reset();
        this.toast.show(this.i18n.t('Đã ghi.'));
      }
    }
  }
}
