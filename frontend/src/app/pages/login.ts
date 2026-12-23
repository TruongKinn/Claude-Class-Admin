import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Action } from '../core/action';
import { ApiConfig } from '../core/api';
import { Session } from '../core/session';
import { Theme } from '../core/theme';
import { Toast } from '../core/toast';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, Icon, TPipe],
  template: `
    <header>
      <span class="space"></span>
      <div class="title">
        <h1>{{ 'Lớp học thêm' | t }}</h1>
        <p class="sub">{{ 'Đăng nhập để tiếp tục' | t }}</p>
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
        <form class="card sign" [formGroup]="form" (ngSubmit)="submit()">
          <h3 class="name">{{ (creating() ? 'Đăng ký trung tâm' : 'Đăng nhập') | t }}</h3>
          @if (creating()) {
            <label class="field"
              >{{ 'Tên trung tâm' | t }}
              <input formControlName="centerName" autocomplete="organization" />
            </label>
            <label class="field"
              >{{ 'Họ tên' | t }}
              <input formControlName="fullName" autocomplete="name" />
            </label>
          }
          @if (creating()) {
            <label class="field"
              >{{ 'Tên đăng nhập' | t }}
              <input
                formControlName="username"
                autocomplete="username"
                autocapitalize="none"
                spellcheck="false"
              />
            </label>
            <label class="field"
              >{{ 'Mật khẩu' | t }}
              <input type="password" formControlName="password" autocomplete="new-password" />
            </label>
          } @else {
            <p class="sub">{{ 'Bạn sẽ nhập tên đăng nhập và mật khẩu trên trang bảo mật.' | t }}</p>
          }
          @if (error()) {
            <p class="error" role="alert">{{ error() | t }}</p>
          }
          <button type="submit" class="btn primary" [disabled]="action.busy()">
            {{ (creating() ? 'Tạo trung tâm' : 'Đăng nhập') | t }}
          </button>
          <button type="button" class="btn" (click)="flipMode()">
            {{ (creating() ? 'Tôi đã có tài khoản' : 'Đăng ký trung tâm mới') | t }}
          </button>
        </form>
        @if (config.native) {
          <div class="card server">
            <label class="field"
              >{{ 'Địa chỉ máy chủ' | t }}
              <input #server type="url" [value]="config.server()" autocapitalize="none" />
            </label>
            <button type="button" class="btn" (click)="saveServer(server.value)">
              {{ 'Lưu địa chỉ' | t }}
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
    .space {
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
      padding: 14px 16px;
    }
    .sign,
    .server {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    @media (max-width: 860px) {
      header {
        flex-wrap: wrap;
        padding: calc(14px + env(safe-area-inset-top)) 16px 8px;
      }
      .space {
        display: block;
        flex: 1;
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
  private readonly toast = inject(Toast);
  protected readonly config = inject(ApiConfig);
  protected readonly theme = inject(Theme);
  /** /login?register=1 mở sẵn biểu mẫu đăng ký. */
  protected readonly creating = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.has('register'),
  );
  protected readonly error = signal('');
  protected readonly action = new Action();
  protected readonly form = inject(NonNullableFormBuilder).group({
    centerName: [''],
    fullName: [''],
    username: [''],
    password: [''],
  });

  protected flipLang(): void {
    const change = { lang: this.theme.appearance().lang === 'en' ? 'vi' : 'en' } as const;
    if (this.theme.draft()) this.theme.preview(change);
    else this.theme.update(change);
  }

  protected flipMode(): void {
    this.creating.update((v) => !v);
    this.error.set('');
  }

  protected saveServer(value: string): void {
    this.toast.show(
      this.config.setServer(value)
        ? 'Đã lưu địa chỉ máy chủ.'
        : 'Địa chỉ phải bắt đầu bằng http:// hoặc https://',
    );
  }

  protected async submit(): Promise<void> {
    const { centerName, fullName, password } = this.form.getRawValue();
    const username = this.form.controls.username.value.trim().toLowerCase();
    const creating = this.creating();
    if (!creating) {
      await this.action.run(() => this.session.login());
      return;
    }
    if (!username || !password || !centerName.trim() || !fullName.trim()) {
      this.error.set('Vui lòng nhập đủ thông tin.');
      return;
    }
    if (!/^[a-z0-9._]{4,60}$/.test(username)) {
      this.error.set('Tên đăng nhập từ 4 đến 60 ký tự: chữ thường, số, dấu chấm, gạch dưới.');
      return;
    }
    if (password.length < 8 || password === username) {
      this.error.set('Mật khẩu phải có ít nhất 8 ký tự.');
      return;
    }
    this.error.set('');
    await this.action.run(() =>
      this.session.register({
        centerName: centerName.trim(),
        fullName: fullName.trim(),
        username,
        password,
      }),
    );
  }
}
