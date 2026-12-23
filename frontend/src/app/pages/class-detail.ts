import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import {
  PAYMENT_LABEL,
  PAYMENT_TONE,
  Student,
  formatSchedule,
  paymentStatus,
} from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { OWNER_TABLE } from './owner-table';

@Component({
  selector: 'app-class-detail',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    @if (classRoom(); as c) {
      <app-page-header
        [heading]="c.name"
        [sub]="schedule(c) + ', ' + (c.teacher | t)"
        back="/owner/classes"
      >
        <a class="btn primary" [routerLink]="['/owner/classes', c.id, 'students', 'new']">{{
          '+ Thêm học sinh' | t
        }}</a>
      </app-page-header>
      <section class="card list table">
        @for (s of students(); track s.id) {
          <div class="row">
            <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
            <h2 class="name">{{ s.name }}</h2>
            <p class="sub">{{ '{n} buổi trong tháng' | t: { n: s.sessions } }}</p>
            <span class="mark"
              ><span class="tag {{ tone[status(s)] }}">{{ label[status(s)] | t }}</span></span
            >
            <div class="actions">
              <a
                class="btn primary"
                [routerLink]="['/students', s.id]"
                [attr.aria-label]="'Hồ sơ của {n}' | t: { n: s.name }"
                >{{ 'Hồ sơ' | t }}</a
              >
              <button
                type="button"
                class="btn"
                [attr.aria-label]="'Xóa {n} khỏi lớp' | t: { n: s.name }"
                (click)="remove(s)"
              >
                {{ 'Xóa khỏi lớp' | t }}
              </button>
            </div>
          </div>
        } @empty {
          <p class="row sub">{{ 'Lớp chưa có học sinh. Bấm "Thêm học sinh" để bắt đầu.' | t }}</p>
        }
      </section>
    } @else {
      <app-page-header
        heading="Không tìm thấy lớp"
        sub="Lớp này không còn trong danh sách."
        back="/owner/classes"
      />
    }
  `,
  styles: OWNER_TABLE,
})
export class ClassDetail {
  private readonly store = inject(SchoolStore);
  private readonly i18n = inject(I18n);
  private readonly toast = inject(Toast);
  readonly classId = input.required<string>();
  protected readonly schedule = formatSchedule;
  protected readonly status = paymentStatus;
  protected readonly label = PAYMENT_LABEL;
  protected readonly tone = PAYMENT_TONE;
  protected readonly classRoom = computed(() => this.store.classById(this.classId()));
  protected readonly students = computed(() => this.store.studentsOf(this.classId()));

  protected remove(student: Student): void {
    const question = this.i18n.t(
      'Xóa {n} khỏi lớp? Học phí và nhận xét của học sinh này cũng bị xóa.',
      { n: student.name },
    );
    if (!confirm(question)) return;
    this.toast.show(
      this.store.removeStudent(student.id)
        ? this.i18n.t('Đã xóa {n}.', { n: student.name })
        : this.i18n.t('Bình là tài khoản mẫu cho vai phụ huynh, không xóa được.'),
    );
  }
}
