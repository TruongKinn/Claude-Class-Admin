import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { Session, homeOf } from '../core/session';

/** Nơi Keycloak trả về sau khi đăng nhập hoặc đổi mật khẩu. */
@Component({
  selector: 'app-auth-callback',
  imports: [RouterLink, TPipe],
  template: `
    <main>
      @if (failed()) {
        <p role="alert">{{ failed() | t }}</p>
        <a class="btn primary" routerLink="/login">{{ 'Đăng nhập' | t }}</a>
      } @else {
        <p>{{ 'Đang đăng nhập…' | t }}</p>
      }
    </main>
  `,
  styles: `
    main {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      padding: 16px;
    }
  `,
})
export class AuthCallback implements OnInit {
  readonly code = input<string>();
  readonly state = input<string>();
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly failed = signal('');

  async ngOnInit(): Promise<void> {
    const code = this.code();
    const state = this.state();
    try {
      const user = code && state ? await this.session.complete(code, state) : null;
      // Không có kết quả mới (hủy đổi mật khẩu, mở lại trang): dùng phiên đang có.
      if (!user) await this.session.restore();
      const role = user?.role ?? this.session.role();
      if (role) await this.router.navigateByUrl(homeOf(role), { replaceUrl: true });
      else this.failed.set('Đăng nhập chưa thành công, hãy thử lại.');
    } catch {
      this.failed.set('Tài khoản không dùng được.');
    }
  }
}
