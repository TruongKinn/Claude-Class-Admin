import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { formatDate } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Homework, TeachingStore, isGraded, submissionOf } from '../core/teaching.store';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-hw',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    <app-page-header heading="Bài tập" [sub]="className()" />
    <section class="card list">
      @for (h of homeworks(); track h.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ h.title | t }}</h2>
            <p class="sub">{{ 'Hạn {d}' | t: { d: date(h.due) } }}</p>
          </div>
          @if (submission(h); as sub) {
            <span class="tag" [class.good]="!graded(sub)">{{
              graded(sub) ? ('{n} điểm' | t: { n: sub.score! }) : ('Đã nộp' | t)
            }}</span>
            @if (!graded(sub)) {
              <div class="actions">
                <a
                  class="btn"
                  [routerLink]="['/student/hw', h.id, 'submit']"
                  [attr.aria-label]="'Sửa bài {n}' | t: { n: h.title }"
                  >{{ 'Sửa bài' | t }}</a
                >
              </div>
            }
          } @else {
            <span class="tag bad">{{ 'Chưa nộp' | t }}</span>
            <div class="actions">
              <a
                class="btn primary"
                [routerLink]="['/student/hw', h.id, 'submit']"
                [attr.aria-label]="'Làm và nộp bài {n}' | t: { n: h.title }"
                >{{ 'Làm và nộp' | t }}</a
              >
            </div>
          }
        </div>
      } @empty {
        <p class="row sub">
          {{ (teaching.homeworks.loading() ? 'Đang tải…' : 'Chưa giao bài nào.') | t }}
        </p>
      }
    </section>
  `,
})
export class StudentHw {
  private readonly store = inject(SchoolStore);
  protected readonly teaching = inject(TeachingStore);
  protected readonly date = formatDate;
  protected readonly graded = isGraded;
  private readonly classId = computed(() => this.store.child()?.classId ?? '');
  protected readonly className = computed(() => this.store.classById(this.classId())?.name ?? '');
  protected readonly homeworks = computed(() =>
    this.teaching.homeworks.value().filter((h) => h.classId === this.classId()),
  );

  constructor() {
    void this.store.students.reload();
    void this.store.classes.reload();
    void this.teaching.homeworks.reload();
  }

  protected submission(h: Homework) {
    return submissionOf(h, this.store.child()?.id ?? '');
  }
}
