import { Component, computed, inject, signal } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';
import { Theme } from '../core/theme';
import { CTA, DISPLAY } from './landing-styles';

/** Dữ liệu ví dụ, không lấy từ máy chủ. */
const ROWS = [
  { name: 'Bình', amount: 1_200_000 },
  { name: 'Chi', amount: 900_000 },
  { name: 'Hà', amount: 1_050_000 },
  { name: 'An', amount: 1_200_000 },
];
const PAID_AT_START = ['An'];

/** Sổ thu bấm thử được trên đầu trang giới thiệu. */
@Component({
  selector: 'app-landing-fee-book',
  imports: [TPipe],
  template: `
    <div class="head">
      <div class="month">{{ 'Sổ thu tháng 12' | t }}</div>
      <div class="group">{{ 'Toán 9, Nhóm A' | t }}</div>
    </div>
    @for (row of rows; track row.name) {
      <div class="line">
        <div class="who">
          <b>{{ row.name }}</b>
          <span>{{ money(row.amount) }}</span>
        </div>
        @if (paid().includes(row.name)) {
          <span class="mark">{{ 'Đã đóng' | t }}</span>
        } @else {
          <button type="button" class="btn cta" (click)="pay(row.name)">
            {{ 'Đã nhận tiền' | t }}
          </button>
        }
      </div>
    }
    <div class="total">
      <div>
        <div class="small">{{ 'Còn phải thu' | t }}</div>
        <div class="owed" aria-live="polite">{{ money(owed()) }}</div>
      </div>
      <button type="button" class="reset" (click)="reset()">{{ 'Làm lại' | t }}</button>
    </div>
    <div class="note">{{ 'Bấm thử một dòng. Tên và số tiền là ví dụ.' | t }}</div>
  `,
  styles: [
    CTA,
    `
      :host {
        display: block;
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 24px;
        padding: 22px 22px 18px;
        box-shadow: 0 30px 60px -30px rgb(0 40 30 / 35%);
      }
      .head,
      .total {
        display: flex;
        justify-content: space-between;
        gap: 12px;
      }
      .head {
        align-items: baseline;
        padding-bottom: 12px;
        border-bottom: 3px double var(--line);
      }
      .month {
        font-family: ${DISPLAY};
        font-size: 20px;
        font-weight: 700;
      }
      .group,
      .small,
      .who span {
        font-size: 13px;
        color: var(--muted);
      }
      .line {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 68px;
        border-bottom: 1px solid var(--line);
      }
      .who {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        font-variant-numeric: tabular-nums;
      }
      .who b {
        font-size: 15px;
      }
      .line .btn.cta {
        flex: none;
        min-height: 44px;
        padding: 0 14px;
        font-size: 13px;
      }
      .mark {
        flex: none;
        padding: 3px 10px;
        border: 3px solid var(--bad);
        border-radius: 8px;
        color: var(--bad);
        font-size: 14px;
        font-weight: 800;
        text-transform: uppercase;
        transform: rotate(-8deg);
        animation: stamp 0.28s ease-out;
      }
      @keyframes stamp {
        from {
          transform: scale(1.8) rotate(-8deg);
          opacity: 0;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .mark {
          animation: none;
        }
      }
      .total {
        align-items: flex-end;
        padding-top: 14px;
      }
      .owed {
        font-family: ${DISPLAY};
        font-size: 32px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
      }
      .reset {
        min-height: 44px;
        border: 0;
        background: transparent;
        color: var(--muted);
        font-size: 13px;
        text-decoration: underline;
      }
      .note {
        font-size: 12px;
        color: var(--muted);
      }
    `,
  ],
})
export class LandingFeeBook {
  private readonly theme = inject(Theme);
  protected readonly rows = ROWS;
  protected readonly paid = signal<readonly string[]>(PAID_AT_START);
  protected readonly owed = computed(() =>
    ROWS.reduce((sum, row) => sum + (this.paid().includes(row.name) ? 0 : row.amount), 0),
  );

  protected money(amount: number): string {
    return amount.toLocaleString(this.theme.appearance().lang === 'en' ? 'en-US' : 'vi-VN') + 'đ';
  }

  protected pay(name: string): void {
    this.paid.update((names) => [...names, name]);
  }

  protected reset(): void {
    this.paid.set(PAID_AT_START);
  }
}
