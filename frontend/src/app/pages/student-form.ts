import { Action } from '../core/action';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-form',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    @if (classRoom(); as c) {
      <app-page-header
        heading="Thêm học sinh"
        [sub]="c.name | t"
        [back]="'/owner/classes/' + c.id"
      />
      <form class="card form" (submit)="$event.preventDefault(); save()">
        <label class="field"
          >{{ 'Họ tên học sinh' | t }}
          <input [formControl]="name" [placeholder]="'Tên học sinh' | t" autocomplete="off" />
        </label>
        @if (error()) {
          <p class="error" role="alert">{{ error() | t }}</p>
        }
        <button type="submit" class="btn primary" [disabled]="action.busy()">
          {{ 'Lưu học sinh' | t }}
        </button>
      </form>
    } @else if (!store.classes.loading()) {
      <app-page-header
        heading="Không tìm thấy lớp"
        sub="Lớp này không còn trong danh sách."
        back="/owner/classes"
      />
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
export class StudentForm {
  protected readonly store = inject(SchoolStore);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18n);
  private readonly toast = inject(Toast);
  protected readonly action = new Action();
  readonly classId = input.required<string>();
  protected readonly classRoom = computed(() => this.store.classById(this.classId()));
  protected readonly name = new FormControl('', { nonNullable: true });
  protected readonly error = signal('');

  constructor() {
    void this.store.classes.reload();
  }

  protected async save(): Promise<void> {
    const name = this.name.value.trim();
    if (!name) {
      this.error.set('Vui lòng nhập họ tên học sinh.');
      return;
    }
    this.error.set('');
    await this.action.run(async () => {
      await this.store.addStudent(this.classId(), name);
      this.toast.show(this.i18n.t('Đã thêm {n}.', { n: name }));
      await this.router.navigate(['/owner/classes', this.classId()]);
    });
  }
}
