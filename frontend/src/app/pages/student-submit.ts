import { Action } from '../core/action';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';
import { TeachingStore, isGraded, submissionOf } from '../core/teaching.store';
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
        <button type="submit" class="btn primary" [disabled]="action.busy()">
          {{ 'Nộp bài' | t }}
        </button>
        @if (error()) {
          <p class="error" role="alert">{{ 'Vui lòng nhập đủ thông tin.' | t }}</p>
        }
      </form>
    } @else if (!teaching.homeworks.loading() && !store.students.loading()) {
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
  protected readonly store = inject(SchoolStore);
  protected readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  private readonly router = inject(Router);
  protected readonly action = new Action();
  readonly hwId = input.required<string>();
  protected readonly answer = new FormControl('', { nonNullable: true });
  protected readonly error = signal(false);
  /** Chỉ bài của lớp mình và chưa chấm. */
  protected readonly homework = computed(() => {
    const me = this.store.child();
    return this.teaching.homeworks.value().find((h) => {
      if (h.id !== this.hwId() || h.classId !== me?.classId) return false;
      const sub = submissionOf(h, me.id);
      return !sub || !isGraded(sub);
    });
  });

  constructor() {
    void this.store.students.reload();
    void this.teaching.homeworks.reload();
    // Đã nộp rồi thì điền sẵn bài cũ để sửa.
    effect(() => {
      const h = this.homework();
      const old = h && submissionOf(h, this.store.child()!.id)?.answer;
      if (old && !this.answer.value) this.answer.setValue(old);
    });
  }

  protected async submit(): Promise<void> {
    const answer = this.answer.value.trim();
    this.error.set(!answer);
    if (!answer) return;
    if (await this.action.run(() => this.teaching.submit(this.hwId(), answer))) {
      this.toast.show(this.i18n.t('Đã nộp bài.'));
      await this.router.navigateByUrl('/student/hw');
    }
  }
}
