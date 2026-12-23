import { Action } from '../core/action';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Doc, TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-docs',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    <app-page-header heading="Tài liệu" [sub]="'{n} tài liệu' | t: { n: teaching.docs.value().length }" />
    <div class="stack">
      <form class="card grid" [formGroup]="form" (ngSubmit)="add()">
        <label class="field"
          >{{ 'Tên tài liệu mới' | t }}
          <input formControlName="name" [placeholder]="'Đề cương học kỳ' | t" autocomplete="off" />
        </label>
        <button type="submit" class="btn primary" [disabled]="action.busy()">
          {{ 'Thêm tài liệu' | t }}
        </button>
        @if (error()) {
          <p class="error" role="alert">{{ error() | t }}</p>
        }
      </form>
      <section class="card list">
        @for (d of teaching.docs.value(); track d.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ d.name | t }}</h2>
            </div>
            <span class="tag" [class.good]="d.shared">{{
              (d.shared ? 'Đã chia sẻ' : 'Riêng tư') | t
            }}</span>
            <div class="actions">
              <button
                type="button"
                class="btn primary"
                [disabled]="action.busy()"
                [attr.aria-label]="((d.shared ? 'Ngừng chia sẻ' : 'Chia sẻ') | t) + ': ' + d.name"
                (click)="toggle(d)"
              >
                {{ (d.shared ? 'Ngừng chia sẻ' : 'Chia sẻ') | t }}
              </button>
            </div>
          </div>
        }
      </section>
    </div>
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
export class Docs {
  protected readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
  });

  constructor() {
    void this.teaching.docs.reload();
  }

  protected async add(): Promise<void> {
    if (this.form.invalid) {
      this.error.set('Vui lòng nhập đủ thông tin.');
      return;
    }
    this.error.set('');
    const name = this.form.getRawValue().name.trim();
    if (await this.action.run(() => this.teaching.addDoc(name))) {
      this.form.reset();
      this.toast.show(this.i18n.t('Đã thêm.'));
    }
  }

  protected async toggle(doc: Doc): Promise<void> {
    if (await this.action.run(() => this.teaching.toggleDoc(doc.id))) {
      this.toast.show(this.i18n.t('Đã cập nhật.'));
    }
  }
}
