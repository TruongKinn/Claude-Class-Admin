import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CenterStore } from '../core/center.store';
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
          <select formControlName="teacherId">
            <option value="">{{ 'Chưa phân công' | t }}</option>
            @for (teacher of center.staff.value(); track teacher.id) {
              <option [value]="teacher.id">{{ teacher.name | t }}</option>
            }
          </select>
        </label>
        @if (error()) {
          <p class="error" role="alert">{{ error() | t }}</p>
        }
        <button type="submit" class="btn primary" [disabled]="action.busy()">
          {{ 'Lưu lớp' | t }}
        </button>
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
  private readonly store = inject(SchoolStore);
  protected readonly center = inject(CenterStore);
  private readonly tenant = inject(TenantStore);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);
  private readonly toast = inject(Toast);
  protected readonly weekdays = WEEKDAYS;
  protected readonly days = signal<Weekday[]>([]);
  protected readonly error = signal('');
  protected readonly action = new Action();
  /** Gói Miễn phí chỉ được số lớp giới hạn (máy chủ cũng chặn bằng 402). */
  protected readonly locked = computed(() => {
    const limit = this.tenant.info.value()?.classLimit;
    return !this.tenant.pro() && !!limit && this.store.classes.value().length >= limit;
  });
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    time: ['', Validators.required],
    teacherId: [''],
  });

  constructor() {
    void this.store.classes.reload();
    void this.center.staff.reload();
  }

  protected toggle(day: Weekday): void {
    this.days.update((list) =>
      WEEKDAYS.filter((d) => (d === day ? !list.includes(d) : list.includes(d))),
    );
  }

  protected async save(): Promise<void> {
    if (this.locked()) return;
    if (this.form.invalid || !this.days().length) {
      this.error.set('Vui lòng nhập tên lớp, giờ bắt đầu và chọn ít nhất một ngày học.');
      return;
    }
    this.error.set('');
    const { name, time, teacherId } = this.form.getRawValue();
    await this.action.run(async () => {
      const created = await this.store.addClass({
        name: name.trim(),
        days: this.days(),
        time,
        ...(teacherId ? { teacherId } : {}),
      });
      this.toast.show(this.i18n.t('Đã thêm lớp.'));
      await this.router.navigate(['/owner/classes', created.id]);
    });
  }
}
