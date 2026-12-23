import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatSchedule } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-teacher-home',
  imports: [RouterLink, PageHeader],
  template: `
    <app-page-header heading="Lịch dạy" [sub]="today" />
    <section class="card list">
      @for (c of store.classes(); track c.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ c.name }}</h2>
            <p class="sub">{{ schedule(c) }}</p>
          </div>
          <span class="tag">{{ store.studentsOf(c.id).length }} học sinh</span>
          <div class="actions">
            <a
              class="btn primary"
              [routerLink]="['/teacher/classes', c.id, 'attendance']"
              [attr.aria-label]="'Điểm danh lớp ' + c.name"
              >Điểm danh</a
            >
          </div>
        </div>
      }
    </section>
  `,
})
export class TeacherHome {
  protected readonly store = inject(SchoolStore);
  protected readonly schedule = formatSchedule;
  protected readonly today = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format();
}
