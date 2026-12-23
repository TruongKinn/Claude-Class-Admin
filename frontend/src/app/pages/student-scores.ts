import { Component, computed, inject } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';
import { DEMO_STUDENT_ID } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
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
            <p class="sub">{{ 'Hạn {d}' | t: { d: h.due } }}</p>
          </div>
          <span class="tag">{{ '{n} điểm' | t: { n: h.subs[me].score! } }}</span>
        </div>
      } @empty {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Chưa có điểm' | t }}</h2>
            <p class="sub">{{ 'Nộp bài, rồi vào vai giáo viên để chấm thử.' | t }}</p>
          </div>
        </div>
      }
    </section>
  `,
})
export class StudentScores {
  private readonly store = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  protected readonly me = DEMO_STUDENT_ID;
  protected readonly name = computed(() => this.store.studentById(this.me)?.name ?? '');
  protected readonly graded = computed(() =>
    this.teaching.homeworks().filter((h) => h.subs[this.me]?.score !== undefined),
  );
}
