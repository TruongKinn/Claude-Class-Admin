import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';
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
        <button type="submit" class="btn primary">{{ 'Lưu thông tin' | t }}</button>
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
  private readonly school = inject(SchoolStore);
  private readonly center = inject(CenterStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly current = this.center.legal();
  protected readonly form = inject(NonNullableFormBuilder).group({
    address: [this.current.address, [Validators.required, Validators.pattern(/\S/)]],
    phone: [this.current.phone, [Validators.required, Validators.pattern(/\S/)]],
    place: [this.current.place, [Validators.required, Validators.pattern(/\S/)]],
    mode: [this.current.mode, [Validators.required, Validators.pattern(/\S/)]],
    minutes: [String(this.current.minutes), Validators.required],
    price: [String(this.school.pricePerSession()), Validators.required],
  });

  protected save(): void {
    if (this.form.invalid) {
      this.toast.show('Vui lòng nhập đủ thông tin.');
      return;
    }
    const { address, phone, place, mode, minutes, price } = this.form.getRawValue();
    if (![minutes, price].every((v) => /^\s*\d+\s*$/.test(v) && Number(v) > 0)) {
      this.toast.show('Số phút và học phí phải là số, không có dấu chấm.');
      return;
    }
    this.center.updateLegal({
      address: address.trim(),
      phone: phone.trim(),
      place: place.trim(),
      mode: mode.trim(),
      minutes: Number(minutes),
    });
    this.school.setPrice(Number(price));
    this.toast.show('Đã lưu hồ sơ.');
    this.router.navigateByUrl('/owner/legal');
  }
}
