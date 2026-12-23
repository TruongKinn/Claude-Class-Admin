import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, effect, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { LegalPaper } from './legal-doc';

@Component({
  selector: 'app-legal-edit',
  imports: [ReactiveFormsModule, PageHeader, LegalPaper, TPipe],
  template: `
    <app-page-header
      heading="Thông tin cơ sở"
      sub="Điền một lần, app dùng lại"
      back="/owner/legal"
    />
    <div class="split">
      <form class="card fields" [formGroup]="form" (ngSubmit)="save()">
        <label class="field"
          >{{ 'Địa chỉ cơ sở' | t }}
          <input formControlName="address" [placeholder]="'Số nhà, đường, phường' | t" />
        </label>
        <label class="field"
          >{{ 'Điện thoại liên lạc' | t }}
          <input type="tel" formControlName="phone" [placeholder]="'Số hotline' | t" />
        </label>
        <label class="field"
          >{{ 'Địa điểm dạy' | t }}
          <input formControlName="place" [placeholder]="'Phòng 1 và 2, địa chỉ' | t" />
        </label>
        <label class="field"
          >{{ 'Hình thức' | t }}
          <input formControlName="mode" [placeholder]="'Trực tiếp tại lớp' | t" />
        </label>
        <label class="field"
          >{{ 'Số phút mỗi buổi' | t }}
          <input formControlName="minutes" inputmode="numeric" placeholder="90" />
        </label>
        <label class="field"
          >{{ 'Học phí mỗi buổi (đ)' | t }}
          <input formControlName="price" inputmode="numeric" placeholder="150000" />
        </label>
        <button type="submit" class="btn primary" [disabled]="action.busy() || !center.legal.loaded()">
          {{ 'Lưu thông tin' | t }}
        </button>
      </form>
      <app-legal-paper class="preview" />
    </div>
  `,
  styles: `
    .fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      align-items: end;
    }
    .fields .btn {
      min-height: 46px;
    }
    @media (max-width: 860px) {
      .fields {
        grid-template-columns: minmax(0, 1fr);
      }
      .preview {
        display: none;
      }
    }
  `,
})
export class LegalEdit {
  protected readonly center = inject(CenterStore);
  private readonly tenant = inject(TenantStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly form = inject(NonNullableFormBuilder).group({
    address: ['', [Validators.required, Validators.pattern(/\S/)]],
    phone: ['', [Validators.required, Validators.pattern(/\S/)]],
    place: ['', [Validators.required, Validators.pattern(/\S/)]],
    mode: ['Trực tiếp tại lớp', [Validators.required, Validators.pattern(/\S/)]],
    minutes: ['90', Validators.required],
    price: ['', Validators.required],
  });

  constructor() {
    void this.center.legal.reload();
    // Điền dữ liệu đã lưu khi về tới, không đè lên chỗ đang gõ.
    effect(() => {
      const legal = this.center.legal.value();
      const price = this.tenant.price();
      const saved = {
        address: legal?.address,
        phone: legal?.phone,
        place: legal?.place,
        mode: legal?.mode,
        minutes: legal?.minutes ? String(legal.minutes) : '',
        price: price ? String(price) : '',
      };
      for (const [name, value] of Object.entries(saved)) {
        const control = this.form.controls[name as keyof typeof saved];
        if (value && control.pristine) control.setValue(value);
      }
    });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.toast.show(this.i18n.t('Vui lòng nhập đủ thông tin.'));
      return;
    }
    const { address, phone, place, mode, minutes, price } = this.form.getRawValue();
    if (![minutes, price].every((v) => /^\s*\d+\s*$/.test(v) && Number(v) > 0)) {
      this.toast.show(this.i18n.t('Số phút và học phí phải là số, không có dấu chấm.'));
      return;
    }
    const data = {
      address: address.trim(),
      phone: phone.trim(),
      place: place.trim(),
      mode: mode.trim(),
      minutes: Number(minutes),
    };
    if (await this.action.run(() => this.center.saveLegal(data, Number(price)))) {
      this.toast.show(this.i18n.t('Đã lưu hồ sơ.'));
      await this.router.navigateByUrl('/owner/legal');
    }
  }
}
