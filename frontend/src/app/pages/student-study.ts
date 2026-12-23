import { Component, computed, inject } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import { DEMO_STUDENT_ID } from '../core/models';
import { TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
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
            <p class="sub">{{ '{n} câu hỏi' | t: { n: x.questions } }}</p>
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
          <div class="actions">
            <button
              type="button"
              class="btn primary"
              [attr.aria-label]="'Xem tài liệu {n}' | t: { n: d.name }"
              (click)="view()"
            >
              {{ 'Xem' | t }}
            </button>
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
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly month = new Date().getMonth() + 1;
  protected readonly exams = computed(() => this.teaching.exams().filter((x) => x.open));
  protected readonly docs = computed(() => this.teaching.docs().filter((d) => d.shared));
  protected readonly mark = computed(
    () => this.teaching.marks()[DEMO_STUDENT_ID] as number | undefined,
  );

  protected view(): void {
    this.toast.show(this.i18n.t('Bản demo: chưa có tệp thật.'));
  }
}
