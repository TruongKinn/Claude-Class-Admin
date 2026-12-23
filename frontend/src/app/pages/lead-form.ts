import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { ProGate } from '../shared/pro-gate';

@Component({
  selector: 'app-lead-form',
  imports: [ReactiveFormsModule, PageHeader, ProGate, TPipe],
  template: `
    <app-page-header
      heading="Thêm khách quan tâm"
      [sub]="tenant.pro() ? 'Tuyển sinh' : 'Cần gói Pro'"
      back="/owner/leads"
    />
    <app-pro-gate message="Tuyển sinh chỉ có trong gói Pro.">
      <form class="card grid" [formGroup]="form" (ngSubmit)="save()">
        <label class="field"
          >{{ 'Họ tên' | t }}
          <input formControlName="name" [placeholder]="'Tên học sinh' | t" autocomplete="off" />
        </label>
        <label class="field"
          >{{ 'Môn quan tâm' | t }}
          <input formControlName="need" [placeholder]="'Toán 7' | t" autocomplete="off" />
        </label>
        @if (error()) {
          <p class="error" role="alert">{{ error() | t }}</p>
        }
        <button type="submit" class="btn primary" [disabled]="action.busy()">
          {{ 'Lưu' | t }}
        </button>
      </form>
    </app-pro-gate>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .error {
      grid-column: 1 / -1;
    }
    @media (max-width: 860px) {
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class LeadForm {
  private readonly center = inject(CenterStore);
  protected readonly tenant = inject(TenantStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    need: ['', [Validators.required, Validators.pattern(/\S/)]],
  });

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.error.set('Vui lòng nhập đủ thông tin.');
      return;
    }
    this.error.set('');
    const { name, need } = this.form.getRawValue();
    if (await this.action.run(() => this.center.addLead(name.trim(), need.trim()))) {
      this.toast.show(this.i18n.t('Đã thêm khách.'));
      await this.router.navigate(['/owner/leads']);
    }
  }
}
