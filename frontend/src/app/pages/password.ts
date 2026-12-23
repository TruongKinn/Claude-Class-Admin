import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Action } from '../core/action';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Session, homeOf } from '../core/session';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-password',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    <app-page-header
      heading="Đổi mật khẩu"
      [sub]="session.user()?.username ?? ''"
      [back]="home()"
    />
    <form class="card form narrow" [formGroup]="form" (ngSubmit)="save()">
      <label class="field"
        >{{ 'Mật khẩu hiện tại' | t }}
        <input type="password" formControlName="current" autocomplete="current-password" />
      </label>
      <label class="field"
        >{{ 'Mật khẩu mới' | t }}
        <input type="password" formControlName="next" autocomplete="new-password" />
      </label>
      @if (error()) {
        <p class="error" role="alert">{{ error() | t }}</p>
      }
      <button type="submit" class="btn primary" [disabled]="action.busy()">
        {{ 'Đổi mật khẩu' | t }}
      </button>
    </form>
  `,
})
export class Password {
  protected readonly session = inject(Session);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({ current: [''], next: [''] });

  protected home(): string {
    return homeOf(this.session.role() ?? 'owner');
  }

  protected async save(): Promise<void> {
    const { current, next } = this.form.getRawValue();
    if (!current || next.length < 8) {
      this.error.set('Mật khẩu phải có ít nhất 8 ký tự.');
      return;
    }
    this.error.set('');
    if (await this.action.run(() => this.session.changePassword(current, next))) {
      this.form.reset();
      this.toast.show(this.i18n.t('Đã đổi mật khẩu.'));
    }
  }
}
