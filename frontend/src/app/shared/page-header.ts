import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { Theme } from '../core/theme';
import { Icon } from './icon';

/** Tiêu đề trang. Nút hành động của trang đặt bên trong thẻ. */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink, Icon, TPipe],
  template: `
    @if (back(); as url) {
      <a class="btn" [routerLink]="url">{{ 'Quay lại' | t }}</a>
    }
    <div class="title">
      <h1>{{ heading() | t }}</h1>
      <p class="sub">{{ sub() | t }}</p>
    </div>
    <div class="actions"><ng-content /></div>
    <div class="tools">
      <button
        type="button"
        class="tool lang"
        (click)="toggleLang()"
        [attr.aria-label]="
          theme.appearance().lang === 'vi' ? 'Switch to English' : 'Chuyển sang tiếng Việt'
        "
      >
        {{ theme.appearance().lang === 'vi' ? 'EN' : 'VI' }}
      </button>
      <button
        type="button"
        class="tool"
        (click)="theme.toggleMode()"
        [attr.aria-label]="(theme.dark() ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối') | t"
      >
        <app-icon [name]="theme.dark() ? 'sun' : 'moon'" />
      </button>
      <a class="tool" routerLink="/appearance" [attr.aria-label]="'Chọn giao diện' | t"
        ><app-icon name="palette"
      /></a>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 18px 0 10px;
    }
    .title {
      flex: 1;
      min-width: 0;
    }
    h1 {
      font-size: 28px;
      line-height: 1.3;
    }
    .tools {
      display: flex;
      gap: 8px;
    }
    .tool {
      width: 44px;
      height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--line);
      border-radius: var(--rb);
      background: var(--surface);
      color: var(--text);
    }
    .lang {
      font-size: 12px;
      font-weight: 800;
    }
    @media (max-width: 640px) {
      :host {
        flex-wrap: wrap;
      }
      h1 {
        font-size: 22px;
      }
      .actions {
        order: 1;
        flex-basis: 100%;
      }
      .actions:empty {
        display: none;
      }
    }
  `,
})
export class PageHeader {
  protected readonly theme = inject(Theme);
  readonly heading = input.required<string>();
  readonly sub = input('');
  readonly back = input<string>();

  protected toggleLang(): void {
    const lang = this.theme.appearance().lang === 'vi' ? 'en' : 'vi';
    if (this.theme.draft()) this.theme.preview({ lang });
    else this.theme.update({ lang });
  }
}
