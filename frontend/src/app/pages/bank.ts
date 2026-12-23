import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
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
      [sub]="tenant.pro() ? ('{n} câu' | t: { n: teaching.questions.value().length }) : 'Cần gói Pro'"
    />
    <app-pro-gate message="Ngân hàng câu hỏi chỉ có trong gói Pro.">
      <div class="stack">
        <form class="card grid" [formGroup]="form" (ngSubmit)="add()">
          <label class="field"
            >{{ 'Câu hỏi mới' | t }}
            <input formControlName="text" [placeholder]="'Nội dung câu hỏi' | t" />
          </label>
          <button type="submit" class="btn primary" [disabled]="action.busy()">
            {{ 'Thêm câu hỏi' | t }}
          </button>
          @if (error()) {
            <p class="error" role="alert">{{ error() | t }}</p>
          }
        </form>
        <section class="card list">
          @for (q of teaching.questions.value(); track q.id) {
            <div class="row">
              <div class="info">
                <h2 class="name">{{ q.body | t }}</h2>
              </div>
              <span class="tag">{{ level[q.level] | t }}</span>
              <div class="actions">
                <button
                  type="button"
                  class="btn primary"
                  [disabled]="action.busy()"
                  [attr.aria-label]="('Xóa' | t) + ': ' + q.body"
                  (click)="remove(q)"
                >
                  {{ 'Xóa' | t }}
                </button>
              </div>
            </div>
          } @empty {
            <p class="row sub">
              {{ (teaching.questions.loading() ? 'Đang tải…' : 'Chưa có câu hỏi nào.') | t }}
            </p>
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
  protected readonly tenant = inject(TenantStore);
  protected readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly level = { EASY: 'Dễ', MEDIUM: 'Vừa', HARD: 'Khó' };
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    text: ['', [Validators.required, Validators.pattern(/\S/)]],
  });

  constructor() {
    effect(() => {
      if (this.tenant.pro()) void this.teaching.questions.reload();
    });
  }

  protected async add(): Promise<void> {
    if (this.form.invalid) {
      this.error.set('Vui lòng nhập đủ thông tin.');
      return;
    }
    this.error.set('');
    const text = this.form.getRawValue().text.trim();
    if (await this.action.run(() => this.teaching.addQuestion(text))) {
      this.form.reset();
      this.toast.show(this.i18n.t('Đã thêm.'));
    }
  }

  protected async remove(question: Question): Promise<void> {
    if (await this.action.run(() => this.teaching.removeQuestion(question.id))) {
      this.toast.show(this.i18n.t('Đã xóa.'));
    }
  }
}
