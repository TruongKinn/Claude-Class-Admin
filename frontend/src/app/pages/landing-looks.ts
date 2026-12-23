import { Component, OnDestroy, computed, inject } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';
import { Appearance, THEMES, Theme, ThemeDef, themeVars } from '../core/theme';
import { SECTION } from './landing-styles';

/** Chọn theme, cả trang đổi màu theo. Theme Pro chỉ xem thử, rời trang là bỏ. */
@Component({
  selector: 'app-landing-looks',
  imports: [TPipe],
  template: `
    <div class="wrap">
      <div class="intro">
        <h2 class="title">{{ 'Chọn màu cho lớp của bạn' | t }}</h2>
        <p class="lead">
          {{
            'Bấm một theme, cả trang này đổi màu theo. Trong ứng dụng, sáng và tối dùng miễn phí, các theme Pro cần nâng cấp.'
              | t
          }}
        </p>
      </div>
      <div class="swatches">
        @for (look of looks(); track look.def.id) {
          <button
            type="button"
            [attr.data-look]="look.def.id"
            [attr.aria-pressed]="theme.appearance().theme === look.def.id"
            (click)="choose(look.def)"
          >
            <span class="dot" aria-hidden="true" [style.background]="look.hero"></span>
            <span>{{ look.def.name | t }}</span>
            <small>{{ (look.def.pro ? 'Pro' : 'Miễn phí') | t }}</small>
          </button>
        }
      </div>
    </div>
  `,
  styles: [
    SECTION,
    `
      :host {
        background: var(--hero);
        color: var(--on-hero);
      }
      .wrap {
        gap: 28px;
        padding-top: 72px;
        padding-bottom: 72px;
      }
      .intro {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .lead {
        color: inherit;
      }
      .swatches {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      button {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        min-height: 48px;
        padding: 0 16px;
        border: 3px solid transparent;
        border-radius: 999px;
        background: #fff;
        color: #17211e;
        font-size: 14px;
        font-weight: 700;
      }
      button[aria-pressed='true'] {
        border-color: var(--accent);
      }
      .dot {
        flex: none;
        width: 22px;
        height: 22px;
        border: 2px solid #fff;
        border-radius: 50%;
      }
      small {
        font-size: 11px;
        font-weight: 600;
        opacity: 0.75;
      }
    `,
  ],
})
export class LandingLooks implements OnDestroy {
  protected readonly theme = inject(Theme);
  protected readonly looks = computed(() =>
    THEMES.map((def) => ({ def, hero: themeVars(def, this.theme.dark())['--hero'] })),
  );

  /** Giống trang Giao diện: theme miễn phí thì lưu, theme Pro chỉ xem thử. */
  protected choose(def: ThemeDef): void {
    const change: Partial<Appearance> = { theme: def.id };
    if (def.pro) this.theme.preview(change);
    else this.theme.keep(change);
  }

  ngOnDestroy(): void {
    this.theme.cancelPreview();
  }
}
