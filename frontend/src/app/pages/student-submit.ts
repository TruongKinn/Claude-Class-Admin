import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { DEMO_STUDENT_ID } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-submit',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    @if (homework(); as h) {
      <app-page-header heading="Nộp bài" [sub]="h.title" back="/student/hw" />
      <form class="card fields" (submit)="$event.preventDefault(); submit()">
        <label class="field"
          >{{ 'Bài làm' | t }}
          <input [formControl]="answer" [placeholder]="'Nhập đáp án' | t" autocomplete="off" />
        </label>
        <button type="submit" class="btn primary">{{ 'Nộp bài' | t }}</button>
        @if (error()) {
          <p class="error" role="alert">{{ 'Vui lòng nhập đủ thông tin.' | t }}</p>
        }
      </form>
    } @else {
      <app-page-header heading="Không có bài cần nộp" back="/student/hw" />
    }
  `,
  styles: `
    .fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      align-items: end;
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
export class StudentSubmit {
  private readonly store = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  private readonly router = inject(Router);
  readonly hwId = input.required<string>();
  protected readonly answer = new FormControl('', { nonNullable: true });
  protected readonly error = signal(false);
  /** Chỉ bài của lớp mình và chưa nộp. */
  protected readonly homework = computed(() => {
    const classId = this.store.studentById(DEMO_STUDENT_ID)?.classId;
    return this.teaching
      .homeworks()
      .find((h) => h.id === this.hwId() && h.classId === classId && !h.subs[DEMO_STUDENT_ID]);
  });

  protected submit(): void {
    const answer = this.answer.value.trim();
    this.error.set(!answer);
    if (!answer) return;
    this.teaching.submit(this.hwId(), DEMO_STUDENT_ID, answer);
    this.toast.show(this.i18n.t('Đã nộp bài.'));
    this.router.navigateByUrl('/student/hw');
  }
}
