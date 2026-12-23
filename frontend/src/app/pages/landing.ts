import { DOCUMENT } from '@angular/common';
import { Component, OnDestroy, afterNextRender, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { Theme } from '../core/theme';
import { Icon } from '../shared/icon';
import { LandingFaq } from './landing-faq';
import { LandingFeeBook } from './landing-fee-book';
import { LandingLooks } from './landing-looks';
import { LandingPricing } from './landing-pricing';
import { LandingRecords } from './landing-records';
import { LandingRoles } from './landing-roles';
import { CTA, DISPLAY, SECTION } from './landing-styles';

/** Trang giới thiệu cho khách chưa đăng nhập trên web. */
@Component({
  selector: 'app-landing',
  imports: [
    Icon,
    LandingFaq,
    LandingFeeBook,
    LandingLooks,
    LandingPricing,
    LandingRecords,
    LandingRoles,
    RouterLink,
    TPipe,
  ],
  template: `
    <header class="bar">
      <div class="brand">{{ 'Lớp học thêm' | t }}</div>
      <nav [attr.aria-label]="'Mục trên trang' | t">
        @for (link of links; track link.id) {
          <!-- href đầy đủ vì "#id" trơn sẽ tính theo <base href>. -->
          <a [href]="'/#' + link.id" (click)="jump($event, link.id)">{{ link.name | t }}</a>
        }
      </nav>
      <div class="tools">
        <button
          type="button"
          class="tool"
          [attr.aria-label]="'Đổi ngôn ngữ' | t"
          (click)="flipLang()"
        >
          {{ theme.appearance().lang === 'en' ? 'EN' : 'VI' }}
        </button>
        <button
          type="button"
          class="tool"
          [attr.aria-label]="'Đổi nền sáng tối' | t"
          (click)="flipMode()"
        >
          <app-icon [name]="theme.dark() ? 'sun' : 'moon'" />
        </button>
        <a class="btn cta primary small" routerLink="/login" [queryParams]="{ register: 1 }">{{
          'Đăng ký dùng thử' | t
        }}</a>
      </div>
    </header>
    <main [class.large]="theme.appearance().largeText">
      <section class="wrap top">
        <div class="pitch">
          <h1>{{ 'Thu đủ học phí mà không phải ngại nhắc' | t }}</h1>
          <p class="lead">
            {{
              'Một ứng dụng cho lớp học thêm: điểm danh, học phí, lịch học, liên lạc phụ huynh và hồ sơ dạy thêm nằm chung một chỗ.'
                | t
            }}
          </p>
          <div class="actions">
            <a class="btn cta accent" routerLink="/login" [queryParams]="{ register: 1 }">{{
              'Đăng ký dùng thử' | t
            }}</a>
            <a class="btn cta" routerLink="/login">{{ 'Đăng nhập' | t }}</a>
          </div>
          <div class="free">{{ 'Gói Miễn phí cho tối đa 2 lớp.' | t }}</div>
        </div>
        <app-landing-fee-book />
      </section>
      <app-landing-records id="ho-so" tabindex="-1" />
      <app-landing-roles id="vai-tro" tabindex="-1" />
      <app-landing-looks />
      <app-landing-pricing id="gia" tabindex="-1" />
      <app-landing-faq id="hoi-dap" tabindex="-1" />
      <section class="closing">
        <div class="wrap">
          <h2 class="title">{{ 'Cho lớp của bạn dùng thử trước' | t }}</h2>
          <a class="btn cta accent big" routerLink="/login" [queryParams]="{ register: 1 }">{{
            'Đăng ký dùng thử' | t
          }}</a>
        </div>
      </section>
    </main>
    <footer>{{ 'Lớp học thêm, ứng dụng đang phát triển' | t }}</footer>
  `,
  styles: [
    SECTION,
    CTA,
    `
      :host {
        display: block;
        overflow-x: clip;
        font-family: 'Be Vietnam Pro', sans-serif;
      }
      .bar,
      footer {
        width: 100%;
        max-width: 1160px;
        margin: 0 auto;
        padding: 18px 24px;
      }
      .bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px 24px;
      }
      .brand {
        font-family: ${DISPLAY};
        font-size: 20px;
        font-weight: 800;
      }
      nav {
        display: flex;
        flex-wrap: wrap;
        gap: 4px clamp(12px, 2vw, 22px);
      }
      nav a {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        padding: 0 4px;
        color: var(--text);
        font-size: 14px;
        font-weight: 600;
        text-decoration: none;
      }
      nav a:hover {
        text-decoration: underline;
      }
      .tools {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .tool {
        min-width: 44px;
        min-height: 44px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0 12px;
        border: 1px solid var(--line);
        border-radius: 12px;
        background: var(--surface);
        color: var(--text);
        font-size: 13px;
        font-weight: 700;
      }
      .btn.cta.small {
        min-height: 44px;
      }
      .btn.cta.big {
        min-height: 56px;
        font-size: 17px;
      }
      main.large {
        zoom: 1.12;
      }
      .top,
      .closing .wrap {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
      }
      .top {
        gap: 48px;
        padding-top: 40px;
      }
      .pitch {
        flex: 1 1 440px;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 24px;
      }
      h1 {
        font-family: ${DISPLAY};
        font-size: clamp(40px, 6vw, 72px);
        line-height: 1.08;
        font-weight: 800;
        letter-spacing: -0.02em;
        text-wrap: balance;
      }
      .pitch .lead {
        font-size: 19px;
      }
      .actions {
        gap: 12px;
      }
      .free {
        font-size: 14px;
        color: var(--muted);
      }
      app-landing-fee-book {
        flex: 1 1 360px;
        min-width: 0;
        max-width: 480px;
      }
      .closing {
        background: var(--soft);
      }
      .closing .wrap {
        gap: 24px;
        padding-top: 72px;
        padding-bottom: 72px;
      }
      .closing h2 {
        flex: 1 1 380px;
        min-width: 0;
      }
      footer {
        padding-top: 28px;
        padding-bottom: 36px;
        font-size: 13px;
        color: var(--muted);
      }
    `,
  ],
})
export class Landing implements OnDestroy {
  protected readonly theme = inject(Theme);
  private readonly document = inject(DOCUMENT);
  protected readonly links = [
    { id: 'ho-so', name: 'Hồ sơ dạy thêm' },
    { id: 'vai-tro', name: 'Cho từng người' },
    { id: 'gia', name: 'Giá' },
    { id: 'hoi-dap', name: 'Hỏi đáp' },
  ];

  constructor() {
    // Mở thẳng địa chỉ có #mục thì cuộn tới sau khi trang đã vẽ.
    const fragment = inject(ActivatedRoute).snapshot.fragment;
    afterNextRender(() => {
      if (fragment) this.scrollTo(fragment);
    });
  }

  protected jump(event: MouseEvent, id: string): void {
    // Ctrl/Shift + bấm vẫn mở tab mới như liên kết thường.
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.scrollTo(id);
  }

  protected flipLang(): void {
    this.theme.keep({ lang: this.theme.appearance().lang === 'en' ? 'vi' : 'en' });
  }

  protected flipMode(): void {
    this.theme.keep({ mode: this.theme.dark() ? 'light' : 'dark' });
  }

  ngOnDestroy(): void {
    // Trang kế (đăng nhập, đăng ký) bắt đầu từ đầu trang.
    this.document.documentElement.scrollTop = 0;
  }

  private scrollTo(id: string): void {
    const section = this.document.getElementById(id);
    section?.focus({ preventScroll: true });
    section?.scrollIntoView?.();
  }
}
