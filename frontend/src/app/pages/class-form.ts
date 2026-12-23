import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { WEEKDAYS, Weekday } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-class-form',
  imports: [ReactiveFormsModule, PageHeader],
  template: `
    <app-page-header heading="Thêm lớp" sub="Nhập thông tin lớp mới" back="/owner/classes" />
    <form class="card form" [formGroup]="form" (ngSubmit)="save()">
      <label class="field"
        >Tên lớp
        <input formControlName="name" placeholder="Toán 7, Nhóm C" autocomplete="off" />
      </label>
      <div class="field" role="group" aria-labelledby="days-label">
        <span id="days-label">Ngày học</span>
        <div class="actions">
          @for (day of weekdays; track day) {
            <button
              type="button"
              class="pill"
              [attr.aria-pressed]="days().includes(day)"
              (click)="toggle(day)"
            >
              {{ day }}
            </button>
          }
        </div>
      </div>
      <label class="field"
        >Giờ bắt đầu
        <input type="time" formControlName="time" />
      </label>
      <label class="field"
        >Giáo viên
        <select formControlName="teacher">
          @for (t of store.teachers(); track t) {
            <option [value]="t">{{ t }}</option>
          }
        </select>
      </label>
      @if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }
      <button type="submit" class="btn primary">Lưu lớp</button>
    </form>
  `,
})
export class ClassForm {
  protected readonly store = inject(SchoolStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  protected readonly weekdays = WEEKDAYS;
  protected readonly days = signal<Weekday[]>([]);
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    time: ['', Validators.required],
    teacher: [this.store.teachers()[0], Validators.required],
  });

  protected toggle(day: Weekday): void {
    this.days.update((list) =>
      WEEKDAYS.filter((d) => (d === day ? !list.includes(d) : list.includes(d))),
    );
  }

  protected save(): void {
    if (this.form.invalid || !this.days().length) {
      this.error.set('Vui lòng nhập tên lớp, giờ bắt đầu và chọn ít nhất một ngày học.');
      return;
    }
    const { name, time, teacher } = this.form.getRawValue();
    const id = this.store.addClass({ name: name.trim(), days: this.days(), time, teacher });
    this.toast.show('Đã thêm lớp.');
    this.router.navigate(['/owner/classes', id]);
  }
}
