import { Action } from '../core/action';
import { Component, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { WEEKDAYS } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-slot-form',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    <app-page-header heading="Xếp buổi học" sub="Tự kiểm tra trùng phòng" back="/owner/slots" />
    <form class="card grid" [formGroup]="form" (ngSubmit)="save()">
      <label class="field"
        >{{ 'Lớp học' | t }}
        <select formControlName="classId">
          @for (c of school.classes.value(); track c.id) {
            <option [value]="c.id">{{ c.name }}</option>
          }
        </select>
      </label>
      <label class="field"
        >{{ 'Thứ' | t }}
        <select formControlName="day">
          @for (d of weekdays; track d) {
            <option [value]="d">{{ d }}</option>
          }
        </select>
      </label>
      <label class="field"
        >{{ 'Giờ' | t }}
        <input type="time" formControlName="time" />
      </label>
      <label class="field"
        >{{ 'Phòng' | t }}
        <select formControlName="room">
          @for (r of center.rooms.value(); track r.id) {
            <option [value]="r.name">{{ r.name | t }}</option>
          }
        </select>
      </label>
      @if (error()) {
        <p class="error" role="alert">{{ error() | t }}</p>
      }
      <button type="submit" class="btn primary" [disabled]="action.busy()">
        {{ 'Lưu buổi' | t }}
      </button>
    </form>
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
export class SlotForm {
  protected readonly center = inject(CenterStore);
  protected readonly school = inject(SchoolStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly weekdays = WEEKDAYS;
  protected readonly error = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    classId: ['', Validators.required],
    day: ['T2', Validators.required],
    time: ['', Validators.required],
    room: ['', Validators.required],
  });

  constructor() {
    void this.school.classes.reload();
    void this.center.rooms.reload();
    // Chọn sẵn mục đầu tiên khi danh sách về.
    effect(() => {
      const { classId, room } = this.form.controls;
      const firstClass = this.school.classes.value()[0];
      const firstRoom = this.center.rooms.value()[0];
      if (!classId.value && firstClass) classId.setValue(firstClass.id);
      if (!room.value && firstRoom) room.setValue(firstRoom.name);
    });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.error.set('Vui lòng nhập đủ thông tin.');
      return;
    }
    this.error.set('');
    if (await this.action.run(() => this.center.addSlot(this.form.getRawValue()))) {
      this.toast.show(this.i18n.t('Đã xếp lịch.'));
      await this.router.navigate(['/owner/slots']);
    }
  }
}
