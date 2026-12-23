import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { PAYMENT_LABEL, PAYMENT_TONE, paymentStatus } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Session } from '../core/session';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-detail',
  imports: [ReactiveFormsModule, PageHeader],
  template: `
    @if (student(); as s) {
      <app-page-header [heading]="'Học sinh ' + s.name" [sub]="className()" [back]="back()" />
      <div class="stack">
        <section class="card stats">
          <div>
            <b>{{ s.sessions }}</b><span>Buổi trong tháng</span>
          </div>
          <div>
            <b>{{ s.present ? 'Có mặt' : 'Vắng' }}</b><span>Buổi gần nhất</span>
          </div>
          <div>
            <b
              ><span class="tag {{ tone[status(s)] }}">{{ label[status(s)] }}</span></b
            ><span>Học phí</span>
          </div>
        </section>
        <section class="card">
          <h2>Nhận xét</h2>
          <p class="note">{{ s.note || 'Chưa có nhận xét.' }}</p>
        </section>
        <form class="card form" (submit)="$event.preventDefault(); save(s.id)">
          <label class="field"
            >Viết nhận xét mới
            <input [formControl]="note" placeholder="Tiến bộ, cần cố gắng..." autocomplete="off" />
          </label>
          @if (error()) {
            <p class="error" role="alert">{{ error() }}</p>
          }
          <button type="submit" class="btn primary">Lưu nhận xét</button>
        </form>
      </div>
    } @else {
      <app-page-header
        heading="Không tìm thấy học sinh"
        sub="Học sinh này không còn trong danh sách."
        [back]="back()"
      />
    }
  `,
  styles: '.note { margin-top: 6px; line-height: 1.6; overflow-wrap: anywhere; }',
})
export class StudentDetail {
  private readonly store = inject(SchoolStore);
  private readonly session = inject(Session);
  private readonly toast = inject(Toast);
  readonly studentId = input.required<string>();
  protected readonly label = PAYMENT_LABEL;
  protected readonly tone = PAYMENT_TONE;
  protected readonly status = paymentStatus;
  protected readonly student = computed(() => this.store.studentById(this.studentId()));
  protected readonly className = computed(
    () => this.store.classById(this.student()?.classId ?? '')?.name ?? '',
  );
  protected readonly back = computed(() => {
    const classId = this.student()?.classId;
    if (this.session.role() === 'teacher')
      return classId ? `/teacher/classes/${classId}/attendance` : '/teacher';
    return classId ? `/owner/classes/${classId}` : '/owner/classes';
  });
  protected readonly note = new FormControl('', { nonNullable: true });
  protected readonly error = signal('');

  protected save(id: string): void {
    const note = this.note.value.trim();
    if (!note) {
      this.error.set('Vui lòng nhập nhận xét.');
      return;
    }
    this.store.setNote(id, note);
    this.note.reset();
    this.error.set('');
    this.toast.show('Đã lưu nhận xét.');
  }
}
