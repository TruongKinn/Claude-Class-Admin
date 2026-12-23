import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Student, formatMoney } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Theme } from '../core/theme';
import { Toast } from '../core/toast';
import { Icon, IconName } from '../shared/icon';
import { PageHeader } from '../shared/page-header';
import { legalData, legalStatus } from './legal-doc';

const RING = 2 * Math.PI * 50;
const QUICK: { label: string; icon: IconName; url: string }[] = [
  { label: 'Thu phí', icon: 'fees', url: '/owner/collect' },
  { label: 'Lớp học', icon: 'classes', url: '/owner/classes' },
  { label: 'Hồ sơ', icon: 'legal', url: '/owner/legal' },
  { label: 'Phân hệ', icon: 'more', url: '/owner/more' },
];

@Component({
  selector: 'app-owner-home',
  imports: [RouterLink, PageHeader, Icon, TPipe],
  template: `
    <app-page-header heading="Chào chủ lớp" [sub]="today()" />
    <div class="dash">
      <div class="col">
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
              <p class="label">{{ 'Còn phải thu' | t }}</p>
              <p class="amount">{{ money(outstanding()) }}</p>
              <p>{{ 'Đã thu {n}' | t: { n: money(collected()) } }}</p>
              <p>{{ '{n} phụ huynh chưa đóng' | t: { n: dues().length } }}</p>
            </div>
          </div>
          <a class="btn accent" routerLink="/owner/collect">{{ 'Thu học phí ngay' | t }}</a>
        </section>

        @if (theme.appearance().quick) {
          <nav class="quick" [attr.aria-label]="'Lối tắt' | t">
            @for (q of quick; track q.url) {
              <a [routerLink]="q.url"><app-icon [name]="q.icon" [size]="24" />{{ q.label | t }}</a>
            }
          </nav>
        }

        @if (theme.appearance().schedule) {
          <section class="card sched">
            <h2>{{ 'Lịch lớp' | t }}</h2>
            @for (c of store.classes.value(); track c.id) {
              <div class="line">
                <span class="time">{{ c.time }}</span>
                <div class="info">
                  <p class="name">{{ c.name | t }}</p>
                  <p class="sub">{{ c.days.join(', ') }}, {{ c.teacherName ?? '' | t }}</p>
                </div>
                <a
                  class="btn"
                  [routerLink]="['/owner/classes', c.id]"
                  [attr.aria-label]="'Mở lớp {n}' | t: { n: c.name }"
                  >{{ 'Mở' | t }}</a
                >
              </div>
            }
          </section>
        }
      </div>

      <div class="col">
        @if (theme.appearance().chart) {
          <section class="card chart">
            <h2>{{ 'Học phí đã thu, triệu đồng' | t }}</h2>
            <div class="bars">
              @for (bar of bars(); track $index) {
                <div>
                  <b>{{ bar.text }}</b>
                  <i [class.now]="$last" [style.height.px]="bar.height"></i>
                  <span class="sub">{{ bar.month }}</span>
                </div>
              }
            </div>
          </section>
        }

        <section class="card dues">
          <h2>{{ 'Chưa đóng học phí' | t }}</h2>
          @for (s of dues(); track s.id) {
            <div class="line">
              <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
              <div class="info">
                <p class="name">{{ s.name }}</p>
                <p class="sub">
                  {{ money(s.due) }}
                  @if (s.status === 'PENDING') {
                    · {{ 'Chờ xác nhận' | t }}
                  }
                </p>
              </div>
              <button
                type="button"
                class="btn primary"
                [disabled]="action.busy()"
                [attr.aria-label]="'Đã thu của {n}' | t: { n: s.name }"
                (click)="confirm(s)"
              >
                {{ 'Đã thu' | t }}
              </button>
              <button
                type="button"
                class="btn"
                [disabled]="action.busy()"
                [attr.aria-label]="'Nhắc phụ huynh của {n}' | t: { n: s.name }"
                (click)="remind(s)"
              >
                {{ 'Nhắc' | t }}
              </button>
            </div>
          } @empty {
            <p class="sub">
              {{ (store.students.loading() ? 'Đang tải…' : 'Đã thu đủ tháng này.') | t }}
            </p>
          }
        </section>
      </div>

      <div class="col todos">
        <h2>{{ 'Việc cần làm' | t }}</h2>
        @for (r of todos(); track r.url) {
          <section class="card todo">
            <div class="head">
              <div class="info">
                <p class="name">{{ r.title }}</p>
                <p class="sub">{{ r.sub }}</p>
              </div>
              @if (r.tag) {
                <span class="tag {{ r.tone }}">{{ r.tag | t }}</span>
              }
            </div>
            <div class="actions">
              <a class="btn primary" [routerLink]="r.url">{{ r.action | t }}</a>
              @if (r.extra; as x) {
                <a class="btn" [routerLink]="x.url">{{ x.label | t }}</a>
              }
            </div>
          </section>
        }
      </div>
    </div>
  `,
  styles: `
    .dash {
      display: grid;
      grid-template-columns: minmax(0, 420px) minmax(0, 1fr) minmax(0, 380px);
      gap: 16px;
      align-items: start;
    }
    .col {
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-width: 0;
    }
    .todos {
      gap: 10px;
    }
    .hero {
      display: flex;
      flex-direction: column;
      gap: 16px;
      font-size: 13px;
    }
    .hero .amount {
      font-size: 30px;
    }
    .summary {
      display: flex;
      align-items: center;
      gap: 18px;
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
      font-family: var(--head);
      font-size: 24px;
      font-weight: 800;
    }
    .quick {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
    }
    .quick a {
      min-height: 76px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--r);
      color: var(--text);
      font-size: 12px;
      font-weight: 700;
      text-align: center;
      text-decoration: none;
    }
    .card h2 {
      margin-bottom: 6px;
    }
    .line {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 0;
      border-top: 1px solid var(--line);
    }
    .info {
      flex: 1;
      min-width: 0;
    }
    .line .name {
      font-size: 14px;
    }
    .line .sub {
      font-size: 12px;
    }
    .line .btn {
      padding: 0 14px;
    }
    .time {
      font-family: var(--head);
      font-size: 20px;
      font-weight: 800;
    }
    .bars {
      display: flex;
      align-items: flex-end;
      gap: 12px;
      height: 142px;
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
    .bars .sub {
      font-size: 11px;
    }
    .todo {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 14px;
    }
    .head {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    @media (max-width: 1279px) {
      .dash {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .todos {
        grid-column: 1 / -1;
      }
    }

    /* Điện thoại: một cột, thứ tự khối theo thiết kế. */
    @media (max-width: 860px) {
      .dash {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
      }
      .col:not(.todos) {
        display: contents;
      }
      .quick {
        order: 1;
      }
      .dues {
        order: 2;
      }
      .chart {
        order: 3;
      }
      .sched {
        order: 4;
      }
      .todos {
        order: 5;
      }
    }
  `,
})
export class OwnerHome {
  protected readonly store = inject(SchoolStore);
  private readonly center = inject(CenterStore);
  private readonly tenant = inject(TenantStore);
  protected readonly theme = inject(Theme);
  private readonly i18n = inject(I18n);
  private readonly toast = inject(Toast);
  protected readonly action = new Action();
  protected readonly money = formatMoney;
  protected readonly quick = QUICK;
  protected readonly today = computed(() =>
    new Intl.DateTimeFormat(this.theme.appearance().lang === 'en' ? 'en-GB' : 'vi-VN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(),
  );

  protected readonly dues = computed(() => this.store.students.value().filter((s) => s.due > 0));
  protected readonly collected = computed(() => this.store.summary.value()?.collected ?? 0);
  protected readonly outstanding = computed(() => this.store.summary.value()?.outstanding ?? 0);
  protected readonly ratio = computed(() => {
    const total = this.collected() + this.outstanding();
    return total ? this.collected() / total : 0;
  });
  protected readonly percent = computed(() => Math.round(this.ratio() * 100));
  protected readonly ringDash = computed(() => `${this.ratio() * RING} ${RING}`);
  protected readonly bars = computed(() => {
    const history = this.store.summary.value()?.history ?? [];
    const top = Math.max(1, ...history.map((h) => h.collected));
    return history.map((h) => ({
      month: 'T' + Number(h.month.slice(5, 7)),
      text: (h.collected / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }),
      height: Math.round((h.collected / top) * 100),
    }));
  });

  // Gọi t() trong computed: đổi ngôn ngữ thì tự tính lại.
  protected readonly todos = computed(() => {
    const t = (text: string, params?: Record<string, number>) => this.i18n.t(text, params);
    const { checks, ready, stale } = legalStatus(legalData(this.store, this.center, this.tenant));
    const full = !stale && ready === checks.length;
    const pro = this.tenant.pro();
    const risky = this.store.risk.value().length;
    const pending = this.store.summary.value()?.pendingStudents ?? 0;
    return [
      {
        title: t(stale ? 'Trang công khai đã cũ' : 'Hồ sơ dạy thêm'),
        sub: stale
          ? t('Thông tin vừa đổi, cần đăng lại')
          : t('Đã đủ {r} trên {n} mục', { r: ready, n: checks.length }),
        tag: full ? 'Đủ' : 'Thiếu',
        tone: full ? 'good' : 'bad',
        url: '/owner/legal',
        action: 'Mở hồ sơ',
        extra: null,
      },
      {
        title: t(pro ? 'Đang dùng gói Pro' : 'Đang dùng gói Miễn phí'),
        sub: t(pro ? 'Đã mở tất cả chức năng' : 'Nâng cấp để mở chức năng nâng cao'),
        tag: '',
        tone: '',
        url: '/owner/plan',
        action: 'Xem gói',
        extra: null,
      },
      {
        title: t('{n} học sinh có nguy cơ nghỉ', { n: risky }),
        sub: t('Vắng nhiều hoặc vắng hôm nay'),
        tag: risky ? 'Chú ý' : '',
        tone: 'bad',
        url: '/owner/risk',
        action: 'Xem cảnh báo',
        extra: null,
      },
      {
        title: t('Khoản chờ xác nhận'),
        sub: t('{n} phụ huynh báo đã chuyển', { n: pending }),
        tag: '',
        tone: '',
        url: '/owner/fees',
        action: 'Xem học phí',
        extra: null,
      },
      {
        title: t('Lớp học'),
        sub: t('Thêm lớp, thêm học sinh'),
        tag: '',
        tone: '',
        url: '/owner/classes',
        action: 'Mở danh sách lớp',
        extra: { url: '/owner/classes/new', label: '+ Lớp mới' },
      },
    ];
  });

  constructor() {
    const { classes, students, summary, risk } = this.store;
    for (const part of [classes, students, summary, risk, this.center.staff, this.center.legal]) {
      void part.reload();
    }
  }

  protected async confirm(student: Student): Promise<void> {
    await this.action.run(async () => {
      const { amount } = await this.store.collect(student.id);
      this.toast.show(
        this.i18n.t('Đã thu {m} của {n}.', { m: formatMoney(amount), n: student.name }),
      );
    });
  }

  protected async remind(student: Student): Promise<void> {
    if (await this.action.run(() => this.store.remind(student.id))) {
      this.toast.show(this.i18n.t('Đã gửi nhắc.'));
    }
  }
}
