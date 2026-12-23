import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { DEMO_STUDENT_ID } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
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
            <p class="sub">{{ 'Hạn {d}' | t: { d: h.due } }}</p>
          </div>
          @if (h.subs[me]; as sub) {
            <span class="tag" [class.good]="sub.score === undefined">{{
              sub.score === undefined ? ('Đã nộp' | t) : ('{n} điểm' | t: { n: sub.score })
            }}</span>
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
        <p class="row sub">{{ 'Chưa giao bài nào.' | t }}</p>
      }
    </section>
  `,
})
export class StudentHw {
  private readonly store = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  protected readonly me = DEMO_STUDENT_ID;
  private readonly classId = computed(() => this.store.studentById(this.me)?.classId ?? '');
  protected readonly className = computed(() => this.store.classById(this.classId())?.name ?? '');
  protected readonly homeworks = computed(() =>
    this.teaching.homeworks().filter((h) => h.classId === this.classId()),
  );
}
