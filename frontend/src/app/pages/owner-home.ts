import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Student, formatMoney } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

const RING = 2 * Math.PI * 50;
/** Doanh thu 5 tháng trước (triệu đồng), là số mẫu trong thiết kế. */
const PAST_MONTHS = [4.2, 3.8, 5.1, 5.4, 5.7];

@Component({
  selector: 'app-owner-home',
  imports: [RouterLink, PageHeader],
  template: `
    <app-page-header heading="Chào chủ lớp" [sub]="today" />
    <div class="grid">
      <div class="stack">
        <section class="hero">
          <div class="summary">
            <div class="ring">
              <svg aria-hidden="true" viewBox="0 0 118 118">
                <circle class="track" cx="59" cy="59" r="50" />
                @if (ratio() > 0) {
                  <circle
                    class="value"
                    cx="59"
                    cy="59"
                    r="50"
                    [attr.stroke-dasharray]="ringDash()"
                  />
                }
              </svg>
              <span>{{ percent() }}%</span>
            </div>
            <div>
              <p>Còn phải thu</p>
              <p class="amount">{{ money(store.outstanding()) }}</p>
              <p>Đã thu {{ money(store.collected()) }}</p>
              <p>{{ dues().length }} học sinh chưa đóng xong</p>
            </div>
          </div>
          <a class="btn accent" routerLink="/owner/fees">Thu học phí ngay</a>
        </section>

        <section class="card">
          <h2>Lịch lớp</h2>
          @for (c of store.classes(); track c.id) {
            <div class="line">
              <span class="time">{{ c.time }}</span>
              <div class="info">
                <p class="name">{{ c.name }}</p>
                <p class="sub">{{ c.days.join(', ') }}, {{ c.teacher }}</p>
              </div>
              <a
                class="btn"
                [routerLink]="['/owner/classes', c.id]"
                [attr.aria-label]="'Mở lớp ' + c.name"
                >Mở</a
              >
            </div>
          }
        </section>
      </div>

      <div class="stack">
        <section class="card">
          <h2>Học phí đã thu, triệu đồng</h2>
          <div class="bars">
            @for (bar of bars(); track $index) {
              <div>
                <b>{{ bar.text }}</b>
                <i [class.now]="$last" [style.height.px]="bar.height"></i>
                <span class="sub">{{ bar.month }}</span>
              </div>
            }
          </div>
          <p class="sub">Các tháng trước là số liệu mẫu</p>
        </section>

        <section class="card">
          <h2>Chưa đóng học phí</h2>
          @for (s of dues(); track s.id) {
            <div class="line">
              <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
              <div class="info">
                <p class="name">{{ s.name }}</p>
                <p class="sub">
                  {{ money(store.dueOf(s)) + (s.reported ? ', chờ xác nhận' : '') }}
                </p>
              </div>
              <button
                type="button"
                class="btn primary"
                [attr.aria-label]="'Đã thu của ' + s.name"
                (click)="confirm(s)"
              >
                Đã thu
              </button>
            </div>
          } @empty {
            <p class="sub">Đã thu đủ tháng này.</p>
          }
        </section>
      </div>
    </div>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: minmax(0, 420px) minmax(0, 1fr);
      gap: 16px;
      align-items: start;
    }
    .hero {
      display: flex;
      flex-direction: column;
      gap: 16px;
      font-size: 13px;
    }
    .summary {
      display: flex;
      align-items: center;
      gap: 18px;
    }
    .amount {
      font-size: 28px;
      font-weight: 800;
      line-height: 1.3;
    }
    .ring {
      position: relative;
      flex: none;
      width: 118px;
      height: 118px;
    }
    .ring svg {
      transform: rotate(-90deg);
    }
    .ring circle {
      fill: none;
      stroke-width: 12;
    }
    .track {
      stroke: var(--on-hero);
      opacity: 0.22;
    }
    .value {
      stroke: var(--accent);
      stroke-linecap: round;
    }
    .ring span {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      font-weight: 800;
    }
    h2 {
      margin-bottom: 6px;
    }
    .line {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 0;
      border-top: 1px solid var(--line);
    }
    .info {
      flex: 1;
      min-width: 0;
    }
    .time {
      font-size: 20px;
      font-weight: 800;
    }
    .bars {
      display: flex;
      align-items: flex-end;
      gap: 12px;
      height: 150px;
      margin-bottom: 6px;
    }
    .bars div {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      font-size: 11px;
    }
    .bars i {
      width: 100%;
      border-radius: min(var(--r), 8px);
      background: color-mix(in srgb, var(--pri) 30%, var(--surface));
    }
    .bars i.now {
      background: var(--pri);
    }
    @media (max-width: 1080px) {
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class OwnerHome {
  protected readonly store = inject(SchoolStore);
  private readonly toast = inject(Toast);
  protected readonly money = formatMoney;
  protected readonly today = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format();

  protected readonly dues = computed(() =>
    this.store.students().filter((s) => this.store.dueOf(s) > 0),
  );
  protected readonly ratio = computed(() => {
    const total = this.store.collected() + this.store.outstanding();
    return total ? this.store.collected() / total : 0;
  });
  protected readonly percent = computed(() => Math.round(this.ratio() * 100));
  protected readonly ringDash = computed(() => `${this.ratio() * RING} ${RING}`);
  protected readonly bars = computed(() => {
    const values = [...PAST_MONTHS, this.store.collected() / 1e6];
    const top = Math.max(...values);
    const now = new Date();
    return values.map((value, i) => ({
      month:
        'T' +
        (new Date(now.getFullYear(), now.getMonth() - (values.length - 1 - i), 1).getMonth() + 1),
      text: value.toLocaleString('vi-VN', { maximumFractionDigits: 1 }),
      height: Math.round((value / top) * 100),
    }));
  });

  protected confirm(student: Student): void {
    const amount = this.store.confirmPayment(student.id);
    this.toast.show(`Đã thu ${formatMoney(amount)} của ${student.name}.`);
  }
}
