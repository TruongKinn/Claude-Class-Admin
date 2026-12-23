import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CenterStore, PAY_PER_SESSION } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { formatMoney } from '../core/models';
import { SchoolStore } from '../core/school.store';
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
      [sub]="center.pro() ? ('Tháng {n}' | t: { n: month }) : 'Cần gói Pro'"
    />
    <app-pro-gate message="Thu chi chỉ có trong gói Pro.">
      <div class="stack">
        <section class="card stats">
          <div>
            <b>{{ short(school.collected()) }}</b><span>{{ 'Thu' | t }}</span>
          </div>
          <div>
            <b>{{ short(spent()) }}</b><span>{{ 'Chi' | t }}</span>
          </div>
          <div>
            <b>{{ short(school.collected() - spent()) }}</b><span>{{ 'Còn lại' | t }}</span>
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
          <button type="submit" class="btn primary">{{ 'Ghi khoản chi' | t }}</button>
        </form>
        <section class="card list">
          @for (x of center.expenses(); track x.id) {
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
  protected readonly school = inject(SchoolStore);
  private readonly theme = inject(Theme);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly money = formatMoney;
  protected readonly month = new Date().getMonth() + 1;
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    amount: ['', Validators.required],
  });

  /** Chi gồm các khoản đã ghi và lương đã trả. */
  protected readonly spent = computed(
    () =>
      this.center.expenses().reduce((total, x) => total + x.amount, 0) +
      this.center
        .payroll()
        .filter((p) => p.paid)
        .reduce((total, p) => total + p.sessions * PAY_PER_SESSION, 0),
  );

  /** Số tiền rút gọn theo triệu. */
  protected short(value: number): string {
    const locale = this.theme.appearance().lang === 'en' ? 'en-US' : 'vi-VN';
    return this.i18n.t('{n}tr', { n: (value / 1e6).toLocaleString(locale) });
  }

  protected add(): void {
    const { name, amount } = this.form.getRawValue();
    if (this.form.invalid) {
      this.error.set('Vui lòng nhập đủ thông tin.');
    } else if (!/^\d+$/.test(amount.trim()) || Number(amount) <= 0) {
      this.error.set('Số tiền phải là số, không có dấu chấm.');
    } else {
      this.center.addExpense(name.trim(), Number(amount));
      this.form.reset();
      this.error.set('');
      this.toast.show(this.i18n.t('Đã ghi.'));
    }
  }
}
