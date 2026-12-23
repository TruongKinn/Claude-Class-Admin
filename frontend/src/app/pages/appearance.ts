import { ApiConfig } from '../core/api';
import { TenantStore } from '../core/tenant.store';
import { Component, OnDestroy, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Session, homeOf } from '../core/session';
import {
  Appearance,
  BLOCKS,
  COLORS,
  CORNERS,
  FONTS,
  MODES,
  THEMES,
  ThemeDef,
  Theme,
  themeVars,
} from '../core/theme';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-appearance',
  imports: [PageHeader, RouterLink, TPipe],
  template: `
    <app-page-header heading="Giao diện" [sub]="sub()" [back]="back()" />
    <div class="layout" [class.trying]="trying()">
      <div class="column">
        @if (session.user(); as user) {
          <section>
            <h2 id="account">{{ 'Tài khoản' | t }}</h2>
            <p class="sub hint">{{ user.fullName }}, {{ user.username }}</p>
            <div class="actions fill" role="group" aria-labelledby="account">
              <a class="pill account" routerLink="/password">{{ 'Đổi mật khẩu' | t }}</a>
              <button type="button" class="pill" (click)="session.logout()">
                {{ 'Đăng xuất' | t }}
              </button>
            </div>
          </section>
        }
        <section>
          <h2 id="lang">{{ 'Ngôn ngữ' | t }}</h2>
          <div class="actions fill" role="group" aria-labelledby="lang">
            @for (l of langs; track l.id) {
              <button
                type="button"
                class="pill"
                [attr.aria-pressed]="now().lang === l.id"
                (click)="choose({ lang: l.id }, true)"
              >
                {{ l.name }}
              </button>
            }
          </div>
        </section>
        <section>
          <h2 id="mode">{{ 'Nền' | t }}</h2>
          <div class="actions fill" role="group" aria-labelledby="mode">
            @for (m of modes; track m.id) {
              <button
                type="button"
                class="pill"
                [attr.aria-pressed]="now().mode === m.id"
                (click)="choose({ mode: m.id }, true)"
              >
                {{ m.name | t }}
              </button>
            }
          </div>
          <div class="actions fill" role="group" [attr.aria-label]="'Cỡ chữ' | t">
            @for (s of sizes; track s.name) {
              <button
                type="button"
                class="pill"
                [attr.aria-pressed]="now().largeText === s.large"
                (click)="choose({ largeText: s.large }, true)"
              >
                {{ s.name | t }}
              </button>
            }
          </div>
        </section>
        <section>
          <h2 id="theme">{{ 'Theme' | t }}</h2>
          <div class="themes" role="group" aria-labelledby="theme">
            @for (card of cards(); track card.def.id) {
              <button
                type="button"
                class="themecard"
                [style.border-radius.px]="card.def.r"
                [attr.aria-pressed]="now().theme === card.def.id"
                (click)="choose({ theme: card.def.id }, !card.def.pro)"
              >
                <span class="screen" aria-hidden="true" [style]="card.vars"
                  ><i></i><i></i><i></i
                ></span>
                <b>{{ card.def.name | t }}</b>
                <span class="sub">{{ plan(card.def) | t }}</span>
              </button>
            }
          </div>
        </section>
      </div>
      <div class="column">
        <section>
          <h2 id="color">{{ 'Màu nhấn' | t }}</h2>
          <p class="sub hint">{{ 'Tùy chỉnh thuộc gói Pro, bấm để xem thử' | t }}</p>
          <div class="actions" role="group" aria-labelledby="color">
            @for (c of colors; track c.name) {
              <button
                type="button"
                class="pill color"
                [attr.aria-pressed]="now().color === c.light"
                (click)="choose({ color: c.light }, !c.light)"
              >
                <span
                  class="dot"
                  aria-hidden="true"
                  [style.background]="c.light ?? themePri()"
                ></span
                >{{ c.name | t }}
              </button>
            }
          </div>
        </section>
        <section>
          <h2 id="corner">{{ 'Bo góc' | t }}</h2>
          <div class="actions" role="group" aria-labelledby="corner">
            @for (c of corners; track c.name) {
              <button
                type="button"
                class="pill"
                [attr.aria-pressed]="now().corner === c.id"
                (click)="choose({ corner: c.id }, !c.id)"
              >
                {{ c.name | t }}
              </button>
            }
          </div>
        </section>
        <section>
          <h2 id="font">{{ 'Font chữ' | t }}</h2>
          <div class="actions" role="group" aria-labelledby="font">
            @for (f of fonts; track f.name) {
              <button
                type="button"
                class="pill"
                [style.font-family]="f.id && '&quot;' + f.id + '&quot;'"
                [attr.aria-pressed]="now().font === f.id"
                (click)="choose({ font: f.id }, !f.id)"
              >
                {{ f.name | t }}
              </button>
            }
          </div>
        </section>
        <section>
          <h2 id="blocks">{{ 'Trang chủ' | t }}</h2>
          <div class="blocks" role="group" aria-labelledby="blocks">
            @for (b of blocks; track b.id) {
              <button
                type="button"
                class="pill block"
                [attr.aria-pressed]="now()[b.id]"
                (click)="toggle(b.id)"
              >
                <span>{{ b.name | t }}</span>
                <span class="sub">{{ (now()[b.id] ? 'Đang hiện' : 'Đang ẩn') | t }}</span>
              </button>
            }
          </div>
        </section>
      </div>
    </div>
    @if (trying()) {
      <div class="bar" role="status">
        <div class="info">
          <b>{{ 'Đang xem thử giao diện Pro' | t }}</b>
          <p>{{ 'Rời màn này sẽ trở về giao diện cũ' | t }}</p>
        </div>
        <button type="button" class="btn ghost" (click)="theme.cancelPreview()">
          {{ 'Bỏ xem thử' | t }}
        </button>
        @if (canBuy()) {
          <button type="button" class="btn unlock" (click)="unlock()">
            {{ 'Dùng thử 14 ngày' | t }}
          </button>
        } @else {
          <strong>{{ 'Chủ lớp cần mở Pro' | t }}</strong>
        }
      </div>
    }
  `,
  styles: `
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 460px;
      gap: 28px;
      align-items: start;
    }
    .layout.trying {
      padding-bottom: 90px;
    }
    .column {
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    h2 {
      margin-bottom: 8px;
      font-size: 16px;
    }
    .hint {
      margin: -4px 0 8px;
      font-size: 12px;
    }
    .fill + .fill {
      margin-top: 8px;
    }
    .fill .pill {
      flex: 1;
    }
    .themes {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
    }
    .themecard {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 8px;
      text-align: left;
      color: var(--text);
      background: var(--surface);
      border: 2px solid var(--line);
    }
    .themecard[aria-pressed='true'] {
      border-color: var(--pri);
    }
    .themecard .sub {
      font-size: 12px;
    }
    .screen {
      display: flex;
      flex-direction: column;
      gap: 5px;
      height: 82px;
      padding: 8px;
      border-radius: max(calc(var(--r) - 8px), 6px);
      background: var(--bg);
    }
    i {
      height: 8px;
      width: 80%;
      border-radius: 4px;
      background: var(--pri);
    }
    i:first-child {
      height: 36px;
      width: 100%;
      border-radius: max(calc(var(--r) - 12px), 4px);
      background: var(--hero);
    }
    i:last-child {
      width: 55%;
      background: var(--accent);
    }
    .account {
      display: flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
    }
    .color {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .dot {
      width: 16px;
      height: 16px;
      border-radius: 8px;
    }
    .blocks {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .block {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .block .sub {
      font-size: 12px;
    }
    .bar {
      position: fixed;
      left: 50%;
      bottom: 20px;
      transform: translateX(-50%);
      width: min(620px, calc(100% - 24px));
      z-index: 5;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-radius: var(--r);
      background: var(--accent);
      color: var(--on-accent);
      box-shadow: 0 8px 24px rgb(0 0 0 / 25%);
    }
    .bar .info {
      flex: 1;
      min-width: 180px;
    }
    .bar p {
      font-size: 12px;
    }
    .unlock {
      background: var(--on-accent);
      color: var(--accent);
    }
    @media (max-width: 1100px) {
      .layout {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    @media (max-width: 860px) {
      .themes {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .bar {
        bottom: calc(84px + env(safe-area-inset-bottom));
      }
    }
  `,
})
export class AppearancePage implements OnDestroy {
  protected readonly session = inject(Session);
  private readonly tenant = inject(TenantStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly theme = inject(Theme);

  protected readonly modes = MODES;
  protected readonly colors = COLORS;
  protected readonly corners = CORNERS;
  protected readonly fonts = FONTS;
  protected readonly blocks = BLOCKS;
  protected readonly langs = [
    { id: 'vi', name: 'Tiếng Việt' },
    { id: 'en', name: 'English' },
  ] as const;
  protected readonly sizes = [
    { large: false, name: 'Chữ chuẩn' },
    { large: true, name: 'Chữ lớn' },
  ];

  protected readonly now = this.theme.appearance;
  protected readonly back = computed(() => {
    const role = this.session.role();
    return role ? homeOf(role) : '/login';
  });
  private readonly current = computed(
    () => THEMES.find((t) => t.id === this.now().theme) ?? THEMES[0],
  );
  protected readonly themePri = computed(
    () => themeVars(this.current(), this.theme.dark())['--pri'],
  );
  protected readonly cards = computed(() =>
    THEMES.map((def) => ({ def, vars: themeVars(def, this.theme.dark()) })),
  );
  protected readonly trying = computed(() => {
    const draft = this.theme.draft() ?? {};
    const saved = this.theme.saved();
    return (
      !this.tenant.pro() &&
      (Object.keys(draft) as (keyof Appearance)[]).some((k) => draft[k] !== saved[k])
    );
  });
  protected readonly canBuy = computed(
    () => this.session.role() === 'owner' && this.tenant.info.value()?.trialUsed === false,
  );

  protected sub(): string {
    const text = this.theme.dark() ? 'Đang dùng {name}, nền tối' : 'Đang dùng {name}, nền sáng';
    return this.i18n.t(text, { name: this.i18n.t(this.current().name) });
  }

  protected plan(def: ThemeDef): string {
    if (!def.pro) return 'Miễn phí';
    return this.tenant.pro() ? 'Pro, đã mở' : 'Pro';
  }

  /** Lựa chọn miễn phí (hoặc đã có Pro) thì lưu, còn lại chỉ xem thử. */
  protected choose(change: Partial<Appearance>, free: boolean): void {
    if (!free && !this.tenant.pro()) {
      this.theme.preview(change);
      return;
    }
    // Lưu làm mất phần xem thử, nên giữ lại các mục khác đang thử.
    const rest = { ...this.theme.draft() };
    for (const key of Object.keys(change) as (keyof Appearance)[]) delete rest[key];
    this.theme.update(change);
    if (Object.keys(rest).length) this.theme.preview(rest);
  }

  protected toggle(id: (typeof BLOCKS)[number]['id']): void {
    this.choose({ [id]: !this.now()[id] }, false);
  }

  protected async unlock(): Promise<void> {
    const draft = { ...this.theme.draft() };
    try {
      await this.tenant.trial();
    } catch {
      return;
    }
    this.theme.update(draft);
    this.toast.show(this.i18n.t('Đã bật dùng thử Pro, giao diện đã được lưu.'));
  }

  ngOnDestroy(): void {
    this.theme.cancelPreview();
  }
}
