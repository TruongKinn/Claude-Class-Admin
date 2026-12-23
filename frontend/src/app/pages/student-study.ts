import { Component, computed, inject } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';
import { currentMonth } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-study',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Học liệu" sub="Đề đang mở và tài liệu" />
    <section class="card list">
      @for (x of exams(); track x.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ x.name | t }}</h2>
            <p class="sub">{{ '{n} câu hỏi' | t: { n: x.questionCount } }}</p>
          </div>
          <span class="tag">{{ 'Đề thi' | t }}</span>
        </div>
      }
      @for (d of docs(); track d.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ d.name | t }}</h2>
            <p class="sub">{{ 'Tài liệu' | t }}</p>
          </div>
        </div>
      }
      @if (mark() !== undefined) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Điểm kiểm tra tháng {n}' | t: { n: month } }}</h2>
            <p class="sub">{{ 'Từ sổ điểm' | t }}</p>
          </div>
          <span class="tag">{{ '{n} điểm' | t: { n: mark()! } }}</span>
        </div>
      }
      @if (!exams().length && !docs().length && mark() === undefined) {
        <p class="row sub">{{ 'Chưa có học liệu.' | t }}</p>
      }
    </section>
  `,
})
export class StudentStudy {
  private readonly teaching = inject(TeachingStore);
  private readonly school = inject(SchoolStore);
  protected readonly month = currentMonth();
  protected readonly exams = computed(() => this.teaching.openExams.value().filter((x) => x.open));
  protected readonly docs = computed(() => this.teaching.docs.value().filter((d) => d.shared));
  protected readonly mark = computed(
    () => this.teaching.marks()[this.school.child()?.id ?? ''] as number | undefined,
  );

  constructor() {
    void this.school.students.reload();
    void this.teaching.openExams.reload();
    void this.teaching.docs.reload();
    void this.teaching.markList.reload();
  }
}
