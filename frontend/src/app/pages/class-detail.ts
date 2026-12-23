import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Student, formatSchedule } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-class-detail',
  imports: [RouterLink, PageHeader],
  template: `
    @if (classRoom(); as c) {
      <app-page-header
        [heading]="c.name"
        [sub]="schedule(c) + ', ' + c.teacher"
        back="/owner/classes"
      >
        <a class="btn primary" [routerLink]="['/owner/classes', c.id, 'students', 'new']"
          >+ Thêm học sinh</a
        >
      </app-page-header>
      <section class="card list">
        @for (s of students(); track s.id) {
          <div class="row">
            <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
            <div class="info">
              <h2 class="name">{{ s.name }}</h2>
              <p class="sub">{{ s.sessions }} buổi trong tháng</p>
            </div>
            <div class="actions">
              <a
                class="btn primary"
                [routerLink]="['/students', s.id]"
                [attr.aria-label]="'Hồ sơ của ' + s.name"
                >Hồ sơ</a
              >
              <button
                type="button"
                class="btn"
                [attr.aria-label]="'Xóa ' + s.name + ' khỏi lớp'"
                (click)="remove(s)"
              >
                Xóa khỏi lớp
              </button>
            </div>
          </div>
        } @empty {
          <p class="row sub">Lớp chưa có học sinh. Bấm "Thêm học sinh" để bắt đầu.</p>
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
})
export class ClassDetail {
  private readonly store = inject(SchoolStore);
  private readonly toast = inject(Toast);
  readonly classId = input.required<string>();
  protected readonly schedule = formatSchedule;
  protected readonly classRoom = computed(() => this.store.classById(this.classId()));
  protected readonly students = computed(() => this.store.studentsOf(this.classId()));

  protected remove(student: Student): void {
    if (!confirm(`Xóa ${student.name} khỏi lớp? Học phí và nhận xét của học sinh này cũng bị xóa.`))
      return;
    this.store.removeStudent(student.id);
    this.toast.show(`Đã xóa ${student.name}.`);
  }
}
