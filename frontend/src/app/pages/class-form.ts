import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CenterStore, FREE_CLASS_LIMIT } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { WEEKDAYS, Weekday } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { ProGate } from '../shared/pro-gate';

@Component({
  selector: 'app-class-form',
  imports: [ReactiveFormsModule, PageHeader, ProGate, TPipe],
  template: `
    <app-page-header
      heading="Thêm lớp"
      [sub]="locked() ? 'Cần gói Pro' : 'Nhập thông tin lớp mới'"
      back="/owner/classes"
    />
    @if (locked()) {
      <app-pro-gate message="Gói Miễn phí tối đa 2 lớp." />
    } @else {
      <form class="card form" [formGroup]="form" (ngSubmit)="save()">
        <label class="field"
          >{{ 'Tên lớp' | t }}
          <input formControlName="name" [placeholder]="'Toán 7, Nhóm C' | t" autocomplete="off" />
        </label>
        <div class="field" role="group" aria-labelledby="days-label">
          <span id="days-label">{{ 'Ngày học' | t }}</span>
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
          >{{ 'Giờ bắt đầu' | t }}
          <input type="time" formControlName="time" />
        </label>
        <label class="field"
          >{{ 'Giáo viên' | t }}
          <select formControlName="teacher">
            @for (teacher of store.teachers(); track teacher) {
              <option [value]="teacher">{{ teacher | t }}</option>
            }
          </select>
        </label>
        @if (error()) {
          <p class="error" role="alert">{{ error() | t }}</p>
        }
        <button type="submit" class="btn primary">{{ 'Lưu lớp' | t }}</button>
      </form>
    }
  `,
  styles: `
    .form {
      max-width: none;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      align-items: end;
    }
    .error {
      grid-column: 1 / -1;
    }
    .form > .btn {
      justify-self: start;
      min-width: 200px;
    }
    @media (max-width: 860px) {
      .form {
        grid-template-columns: minmax(0, 1fr);
      }
      .form > .btn {
        justify-self: stretch;
        min-height: 52px;
      }
    }
  `,
})
export class ClassForm {
  protected readonly store = inject(SchoolStore);
  private readonly center = inject(CenterStore);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);
  private readonly toast = inject(Toast);
  protected readonly weekdays = WEEKDAYS;
  protected readonly days = signal<Weekday[]>([]);
  protected readonly error = signal('');
  /** Gói Miễn phí chỉ được số lớp giới hạn. */
  protected readonly locked = computed(
    () => !this.center.pro() && this.store.classes().length >= FREE_CLASS_LIMIT,
  );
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
    if (this.locked()) return;
    if (this.form.invalid || !this.days().length) {
      this.error.set('Vui lòng nhập tên lớp, giờ bắt đầu và chọn ít nhất một ngày học.');
      return;
    }
    const { name, time, teacher } = this.form.getRawValue();
    const id = this.store.addClass({ name: name.trim(), days: this.days(), time, teacher });
    this.toast.show(this.i18n.t('Đã thêm lớp.'));
    this.router.navigate(['/owner/classes', id]);
  }
}
