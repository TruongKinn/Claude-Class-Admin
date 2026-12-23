import { Component, inject } from '@angular/core';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Exam, TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { ProGate } from '../shared/pro-gate';

@Component({
  selector: 'app-exams',
  imports: [PageHeader, ProGate, TPipe],
  template: `
    <app-page-header
      heading="Đề thi"
      [sub]="center.pro() ? ('{n} đề' | t: { n: teaching.exams().length }) : 'Cần gói Pro'"
    >
      @if (center.pro()) {
        <button type="button" class="btn primary" (click)="create()">
          {{ 'Tạo đề từ ngân hàng' | t }}
        </button>
      }
    </app-page-header>
    <app-pro-gate message="Đề thi chỉ có trong gói Pro.">
      <section class="card list">
        @for (x of teaching.exams(); track x.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ x.name | t }}</h2>
              <p class="sub">{{ '{n} câu hỏi' | t: { n: x.questions } }}</p>
            </div>
            <span class="tag">{{ (x.open ? 'Đang mở' : 'Nháp') | t }}</span>
            <div class="actions">
              <button
                type="button"
                class="btn primary"
                [attr.aria-label]="((x.open ? 'Đóng đề' : 'Mở cho học sinh') | t) + ': ' + x.name"
                (click)="toggle(x)"
              >
                {{ (x.open ? 'Đóng đề' : 'Mở cho học sinh') | t }}
              </button>
            </div>
          </div>
        }
      </section>
    </app-pro-gate>
  `,
})
export class Exams {
  protected readonly center = inject(CenterStore);
  protected readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);

  protected create(): void {
    this.teaching.createExam();
    this.toast.show(this.i18n.t('Đã tạo đề mới.'));
  }

  protected toggle(exam: Exam): void {
    this.teaching.toggleExam(exam.id);
    this.toast.show(this.i18n.t('Đã cập nhật.'));
  }
}
