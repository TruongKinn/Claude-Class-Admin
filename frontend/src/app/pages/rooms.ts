import { Action } from '../core/action';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-rooms',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    <app-page-header heading="Phòng học" [sub]="'{n} phòng' | t: { n: center.rooms.value().length }" />
    <div class="stack">
      <form class="card grid" [formGroup]="form" (ngSubmit)="add()">
        <label class="field"
          >{{ 'Tên phòng mới' | t }}
          <input formControlName="name" [placeholder]="'Phòng 3' | t" autocomplete="off" />
        </label>
        <label class="field"
          >{{ 'Sức chứa' | t }}
          <input
            formControlName="capacity"
            inputmode="numeric"
            placeholder="10"
            autocomplete="off"
          />
        </label>
        @if (error()) {
          <p class="error" role="alert">{{ error() | t }}</p>
        }
        <button type="submit" class="btn primary" [disabled]="action.busy()">
          {{ 'Thêm phòng' | t }}
        </button>
      </form>
      <section class="card list">
        @for (r of center.rooms.value(); track r.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ r.name | t }}</h2>
              <p class="sub">{{ 'Sức chứa {n}' | t: { n: r.capacity } }}</p>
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
export class Rooms {
  protected readonly center = inject(CenterStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    capacity: ['', Validators.required],
  });

  constructor() {
    void this.center.rooms.reload();
  }

  protected async add(): Promise<void> {
    const { name, capacity } = this.form.getRawValue();
    if (this.form.invalid) {
      this.error.set('Vui lòng nhập đủ thông tin.');
    } else if (!/^\d+$/.test(capacity.trim()) || Number(capacity) < 1) {
      this.error.set('Sức chứa phải là số lớn hơn 0.');
    } else {
      this.error.set('');
      if (await this.action.run(() => this.center.addRoom(name.trim(), Number(capacity)))) {
        this.form.reset();
        this.toast.show(this.i18n.t('Đã thêm phòng.'));
      }
    }
  }
}
