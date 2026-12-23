import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Question, TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { ProGate } from '../shared/pro-gate';

@Component({
  selector: 'app-bank',
  imports: [ReactiveFormsModule, PageHeader, ProGate, TPipe],
  template: `
    <app-page-header
      heading="Ngân hàng câu hỏi"
      [sub]="center.pro() ? ('{n} câu' | t: { n: teaching.questions().length }) : 'Cần gói Pro'"
    />
    <app-pro-gate message="Ngân hàng câu hỏi chỉ có trong gói Pro.">
      <div class="stack">
        <form class="card grid" [formGroup]="form" (ngSubmit)="add()">
          <label class="field"
            >{{ 'Câu hỏi mới' | t }}
            <input formControlName="text" [placeholder]="'Nội dung câu hỏi' | t" />
          </label>
          <button type="submit" class="btn primary">{{ 'Thêm câu hỏi' | t }}</button>
          @if (error()) {
            <p class="error" role="alert">{{ error() | t }}</p>
          }
        </form>
        <section class="card list">
          @for (q of teaching.questions(); track q.id) {
            <div class="row">
              <div class="info">
                <h2 class="name">{{ q.text | t }}</h2>
                <p class="sub">{{ 'Toán 9' | t }}</p>
              </div>
              <span class="tag">{{ q.level | t }}</span>
              <div class="actions">
                <button
                  type="button"
                  class="btn primary"
                  [attr.aria-label]="('Xóa' | t) + ': ' + q.text"
                  (click)="remove(q)"
                >
                  {{ 'Xóa' | t }}
                </button>
              </div>
            </div>
          } @empty {
            <p class="row sub">{{ 'Chưa có câu hỏi nào.' | t }}</p>
          }
        </section>
      </div>
    </app-pro-gate>
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      align-items: end;
    }
    .error {
      grid-column: 1 / -1;
    }
    @media (max-width: 860px) {
      .grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class Bank {
  protected readonly center = inject(CenterStore);
  protected readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    text: ['', [Validators.required, Validators.pattern(/\S/)]],
  });

  protected add(): void {
    if (this.form.invalid) {
      this.error.set('Vui lòng nhập đủ thông tin.');
      return;
    }
    this.teaching.addQuestion(this.form.getRawValue().text.trim());
    this.form.reset();
    this.error.set('');
    this.toast.show(this.i18n.t('Đã thêm.'));
  }

  protected remove(question: Question): void {
    this.teaching.removeQuestion(question.id);
    this.toast.show(this.i18n.t('Đã xóa.'));
  }
}
