import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { WEEKDAYS } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-slot-form',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    <app-page-header heading="Xếp buổi học" sub="Tự kiểm tra trùng phòng" back="/owner/slots" />
    <form class="card grid" [formGroup]="form" (ngSubmit)="save()">
      <label class="field"
        >{{ 'Lớp học' | t }}
        <select formControlName="classId">
          @for (c of school.classes(); track c.id) {
            <option [value]="c.id">{{ c.name }}</option>
          }
        </select>
      </label>
      <label class="field"
        >{{ 'Thứ' | t }}
        <select formControlName="day">
          @for (d of weekdays; track d) {
            <option [value]="d">{{ d }}</option>
          }
        </select>
      </label>
      <label class="field"
        >{{ 'Giờ' | t }}
        <input type="time" formControlName="time" />
      </label>
      <label class="field"
        >{{ 'Phòng' | t }}
        <select formControlName="room">
          @for (r of center.rooms(); track r.id) {
            <option [value]="r.name">{{ r.name | t }}</option>
          }
        </select>
      </label>
      @if (error()) {
        <p class="error" role="alert">{{ error() | t }}</p>
      }
      <button type="submit" class="btn primary">{{ 'Lưu buổi' | t }}</button>
    </form>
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
export class SlotForm {
  protected readonly center = inject(CenterStore);
  protected readonly school = inject(SchoolStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly weekdays = WEEKDAYS;
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    classId: [this.school.classes()[0]?.id ?? '', Validators.required],
    day: ['T2', Validators.required],
    time: ['', Validators.required],
    room: [this.center.rooms()[0]?.name ?? '', Validators.required],
  });

  protected save(): void {
    if (this.form.invalid) {
      this.error.set('Vui lòng nhập đủ thông tin.');
      return;
    }
    const { classId, day, time, room } = this.form.getRawValue();
    if (!this.center.addSlot(classId, day, time, room)) {
      this.error.set('Trùng phòng: đã có lớp vào giờ này.');
      return;
    }
    this.toast.show(this.i18n.t('Đã xếp lịch.'));
    this.router.navigate(['/owner/slots']);
  }
}
