import { Component, computed, inject } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';
import { formatDate } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore, isGraded, submissionOf } from '../core/teaching.store';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-scores',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Điểm số" [sub]="name()" />
    <section class="card list">
      @for (h of graded(); track h.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ h.title | t }}</h2>
            <p class="sub">{{ 'Hạn {d}' | t: { d: date(h.due) } }}</p>
          </div>
          <span class="tag">{{ '{n} điểm' | t: { n: h.score } }}</span>
        </div>
      } @empty {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Chưa có điểm' | t }}</h2>
            <p class="sub">{{ 'Điểm hiện ở đây sau khi giáo viên chấm.' | t }}</p>
          </div>
        </div>
      }
    </section>
  `,
})
export class StudentScores {
  private readonly store = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  protected readonly date = formatDate;
  protected readonly name = computed(() => this.store.child()?.name ?? '');
  protected readonly graded = computed(() => {
    const me = this.store.child()?.id ?? '';
    return this.teaching.homeworks.value().flatMap((h) => {
      const sub = submissionOf(h, me);
      return sub && isGraded(sub) ? [{ ...h, score: sub.score! }] : [];
    });
  });

  constructor() {
    void this.store.students.reload();
    void this.teaching.homeworks.reload();
  }
}
