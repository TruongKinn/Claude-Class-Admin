import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Role } from '../core/models';
import { Session, homeOf } from '../core/session';
import { Theme } from '../core/theme';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-login',
  imports: [RouterLink, Icon, TPipe],
  template: `
    <header>
      <span class="demo">DEMO</span>
      <div class="title">
        <h1>{{ 'Lớp học thêm' | t }}</h1>
        <p class="sub">{{ 'Bản demo, chọn vai để vào' | t }}</p>
      </div>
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
        [attr.aria-label]="(theme.dark() ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối') | t"
        (click)="theme.toggleMode()"
      >
        <app-icon [name]="theme.dark() ? 'sun' : 'moon'" />
      </button>
      <a class="tool" routerLink="/theme" [attr.aria-label]="'Chọn giao diện' | t">
        <app-icon name="palette" />
      </a>
    </header>
    <main [class.large]="theme.appearance().largeText">
      <section class="hero">
        <h2>{{ 'Thu đủ học phí, hồ sơ dạy thêm đúng mẫu' | t }}</h2>
        <p>
          {{
            'Một chỗ cho học sinh, lịch lớp, học phí và thông tin công khai. Chọn theme sáng hoặc tối theo ý bạn.'
              | t
          }}
        </p>
      </section>
      <section class="roles">
        @for (item of roles; track item.role) {
          <div class="card">
            <div>
              <h3 class="name">{{ item.name | t }}</h3>
              <p class="sub">{{ item.detail | t }}</p>
            </div>
            <button
              type="button"
              class="btn primary"
              [attr.aria-label]="'Vào vai {name}' | t: { name: (item.name | t) }"
              (click)="enter(item.role)"
            >
              {{ 'Vào' | t }}
            </button>
          </div>
        }
      </section>
    </main>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
    }
    header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 18px 28px 10px;
    }
    .demo {
      display: none;
    }
    .title {
      flex: 1;
    }
    h1 {
      font-size: 28px;
      line-height: 1.3;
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
      font-size: 13px;
      font-weight: 800;
    }
    main {
      flex: 1;
      width: 100%;
      max-width: 1440px;
      margin: 0 auto;
      padding: 8px 76px 28px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: 48px;
      align-items: center;
    }
    main.large {
      zoom: 1.12;
    }
    .hero {
      padding: 56px 48px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .hero h2 {
      font-size: 46px;
      line-height: 1.25;
    }
    .hero p {
      font-size: 17px;
      line-height: 1.6;
    }
    .roles {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 16px;
    }
    @media (max-width: 860px) {
      header {
        flex-wrap: wrap;
        padding: calc(14px + env(safe-area-inset-top)) 16px 8px;
      }
      .demo {
        display: block;
        flex: 1;
        font-size: 13px;
        color: var(--muted);
      }
      .title {
        order: 1;
        flex-basis: 100%;
      }
      h1 {
        font-size: 27px;
      }
      main {
        grid-template-columns: minmax(0, 1fr);
        align-content: start;
        gap: 12px;
        padding: 6px 16px 18px;
      }
      .hero {
        display: none;
      }
    }
  `,
})
export class Login {
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly theme = inject(Theme);
  protected readonly roles: { role: Role; name: string; detail: string }[] = [
    { role: 'owner', name: 'Chủ lớp', detail: 'Lớp, học sinh, học phí, nhân sự, báo cáo' },
    { role: 'teacher', name: 'Giáo viên', detail: 'Điểm danh, bài tập, chấm bài, duyệt nghỉ' },
    { role: 'parent', name: 'Phụ huynh', detail: 'Theo dõi con, đóng học phí, xin nghỉ' },
    { role: 'student', name: 'Học sinh', detail: 'Lịch học, nộp bài, xem điểm' },
    { role: 'admin', name: 'Quản trị nền tảng', detail: 'Trung tâm thuê, gói dịch vụ, thu phí' },
  ];

  protected flipLang(): void {
    const change = { lang: this.theme.appearance().lang === 'en' ? 'vi' : 'en' } as const;
    if (this.theme.draft()) this.theme.preview(change);
    else this.theme.update(change);
  }

  protected enter(role: Role): void {
    this.session.enter(role);
    this.router.navigateByUrl(homeOf(role));
  }
}
