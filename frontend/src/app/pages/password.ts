import { Component, inject } from '@angular/core';
import { Action } from '../core/action';
import { TPipe } from '../core/i18n/i18n';
import { Session, homeOf } from '../core/session';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-password',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header
      heading="Đổi mật khẩu"
      [sub]="session.user()?.username ?? ''"
      [back]="home()"
    />
    <div class="card form narrow">
      <p>{{ 'Bạn sẽ đổi mật khẩu trên trang bảo mật rồi quay lại đây.' | t }}</p>
      <button type="button" class="btn primary" [disabled]="action.busy()" (click)="change()">
        {{ 'Đổi mật khẩu' | t }}
      </button>
    </div>
  `,
})
export class Password {
  protected readonly session = inject(Session);
  protected readonly action = new Action();

  protected home(): string {
    return homeOf(this.session.role() ?? 'owner');
  }

  protected change(): void {
    void this.action.run(() => this.session.changePassword());
  }
}
