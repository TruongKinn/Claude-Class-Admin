import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Action } from '../core/action';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-tenant-form',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    <app-page-header
      heading="Đăng ký trung tâm"
      sub="Bắt đầu với gói Miễn phí"
      back="/admin/tenants"
    />
    <form class="card form narrow" [formGroup]="form" (ngSubmit)="save()">
      <label class="field"
        >{{ 'Tên trung tâm' | t }}
        <input formControlName="name" autocomplete="off" [placeholder]="'Trung tâm 3' | t" />
      </label>
      <label class="field"
        >{{ 'Họ tên chủ lớp' | t }}
        <input formControlName="ownerName" autocomplete="off" />
      </label>
      <label class="field"
        >{{ 'Tên đăng nhập' | t }}
        <input formControlName="ownerUsername" autocomplete="off" autocapitalize="none" />
      </label>
      <label class="field"
        >{{ 'Mật khẩu' | t }}
        <input type="password" formControlName="ownerPassword" autocomplete="new-password" />
      </label>
      @if (error()) {
        <p class="error" role="alert">{{ error() | t }}</p>
      }
      <button type="submit" class="btn primary" [disabled]="action.busy()">{{ 'Tạo' | t }}</button>
    </form>
  `,
})
export class TenantForm {
  private readonly center = inject(CenterStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: [''],
    ownerName: [''],
    ownerUsername: [''],
    ownerPassword: [''],
  });

  protected async save(): Promise<void> {
    const value = this.form.getRawValue();
    const data = {
      name: value.name.trim(),
      ownerName: value.ownerName.trim(),
      ownerUsername: value.ownerUsername.trim().toLowerCase(),
      ownerPassword: value.ownerPassword,
    };
    if (
      !data.name ||
      !data.ownerName ||
      !/^[a-z0-9._]{4,60}$/.test(data.ownerUsername) ||
      data.ownerPassword.length < 8
    ) {
      this.error.set('Nhập họ tên, tên đăng nhập (4 ký tự trở lên) và mật khẩu từ 8 ký tự.');
      return;
    }
    this.error.set('');
    if (await this.action.run(() => this.center.addTenant(data))) {
      this.toast.show(this.i18n.t('Đã tạo trung tâm.'));
      await this.router.navigateByUrl('/admin/tenants');
    }
  }
}
