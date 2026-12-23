import { Component, computed, inject, input } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Student } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-hw-grade',
  imports: [PageHeader, TPipe],
  template: `
    @if (homework(); as h) {
      <app-page-header heading="Chấm bài" [sub]="h.title" back="/teacher/hw" />
      <section class="card list">
        @for (s of students(); track s.id) {
          <div class="row">
            <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
            <div class="info">
              <h2 class="name">{{ s.name }}</h2>
              @if (h.subs[s.id]; as sub) {
                <p class="sub">{{ 'Bài làm: {a}' | t: { a: (sub.answer | t) } }}</p>
              } @else {
                <p class="sub">{{ 'Chưa nộp' | t }}</p>
              }
            </div>
            @if (h.subs[s.id]; as sub) {
              <span class="tag">{{
                sub.score === undefined ? ('Chờ chấm' | t) : ('{n} điểm' | t: { n: sub.score })
              }}</span>
              <div class="actions">
                @for (score of scores; track score) {
                  <button
                    type="button"
                    class="btn"
                    [class.primary]="$first"
                    [attr.aria-label]="'Chấm {n} điểm cho {s}' | t: { n: score, s: s.name }"
                    (click)="grade(s, score)"
                  >
                    {{ '{n} điểm' | t: { n: score } }}
                  </button>
                }
              </div>
            } @else {
              <span class="tag bad">{{ 'Thiếu' | t }}</span>
            }
          </div>
        } @empty {
          <p class="row sub">{{ 'Lớp chưa có học sinh.' | t }}</p>
        }
      </section>
    } @else {
      <app-page-header heading="Không tìm thấy bài tập" back="/teacher/hw" />
    }
  `,
})
export class HwGrade {
  private readonly store = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  readonly hwId = input.required<string>();
  protected readonly scores = [7, 8, 9, 10];
  protected readonly homework = computed(() =>
    this.teaching.homeworks().find((h) => h.id === this.hwId()),
  );
  protected readonly students = computed(() =>
    this.store.studentsOf(this.homework()?.classId ?? ''),
  );

  protected grade(student: Student, score: number): void {
    this.teaching.grade(this.hwId(), student.id, score);
    this.toast.show(this.i18n.t('Đã chấm {n} điểm.', { n: score }));
  }
}
