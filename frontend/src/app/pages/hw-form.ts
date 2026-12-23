import { Action } from '../core/action';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { today } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-hw-form',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    @if (classRoom(); as c) {
      <app-page-header heading="Giao bài" [sub]="c.name" back="/teacher/hw" />
      <form class="card fields" [formGroup]="form" (ngSubmit)="save()">
        <label class="field"
          >{{ 'Tên bài tập' | t }}
          <input formControlName="title" [placeholder]="'Hệ phương trình' | t" autocomplete="off" />
        </label>
        <label class="field"
          >{{ 'Hạn nộp' | t }}
          <input type="date" formControlName="due" [min]="min" />
        </label>
        @if (error()) {
          <p class="error" role="alert">{{ 'Vui lòng nhập đủ thông tin.' | t }}</p>
        }
        <button type="submit" class="btn primary" [disabled]="action.busy()">
          {{ 'Giao cho lớp' | t }}
        </button>
      </form>
    } @else if (!store.classes.loading()) {
      <app-page-header
        heading="Không tìm thấy lớp"
        sub="Lớp này không còn trong danh sách."
        back="/teacher"
      />
    }
  `,
  styles: `
    .fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .error {
      grid-column: 1 / -1;
    }
    @media (max-width: 860px) {
      .fields {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class HwForm {
  protected readonly store = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  private readonly router = inject(Router);
  protected readonly action = new Action();
  protected readonly min = today();
  readonly classId = input.required<string>();
  protected readonly classRoom = computed(() => this.store.classById(this.classId()));
  protected readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true }),
    due: new FormControl('', { nonNullable: true }),
  });
  protected readonly error = signal(false);

  constructor() {
    void this.store.classes.reload();
  }

  protected async save(): Promise<void> {
    const title = this.form.controls.title.value.trim();
    const due = this.form.controls.due.value;
    this.error.set(!title || !due);
    if (this.error()) return;
    if (await this.action.run(() => this.teaching.addHomework(this.classId(), title, due))) {
      this.toast.show(this.i18n.t('Đã giao bài.'));
      await this.router.navigateByUrl('/teacher/hw');
    }
  }
}
