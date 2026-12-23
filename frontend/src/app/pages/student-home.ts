import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { DEMO_STUDENT_ID, WEEKDAYS } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-home',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    <app-page-header heading="Lịch học" [sub]="'Chào {n}' | t: { n: me()?.name ?? '' }" />
    <div class="stack">
      <section class="hero">
        <p class="label">{{ 'Bài tập chưa nộp' | t }}</p>
        <p class="amount">{{ '{n} bài' | t: { n: todo() } }}</p>
        <p class="label">
          {{ (todo() ? 'Nộp trước hạn để được chấm sớm' : 'Bạn đã nộp hết bài') | t }}
        </p>
        <div class="actions">
          <a class="btn accent" routerLink="/student/hw">{{ 'Xem bài tập' | t }}</a>
        </div>
      </section>
      <section class="card list">
        @if (classRoom(); as c) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ c.name }}</h2>
              <p class="sub">
                {{ isToday() ? ('Hôm nay' | t) : c.days.join(', ') }}, {{ c.time }},
                {{ c.teacher }}
              </p>
            </div>
            <div class="actions">
              <a class="btn primary" routerLink="/student/hw">{{ 'Xem bài tập' | t }}</a>
            </div>
          </div>
        }
        @for (n of notices(); track $index) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ n | t }}</h2>
              <p class="sub">{{ 'Thông báo' | t }}</p>
            </div>
          </div>
        }
      </section>
    </div>
  `,
})
export class StudentHome {
  private readonly store = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  protected readonly me = computed(() => this.store.studentById(DEMO_STUDENT_ID));
  protected readonly classRoom = computed(() => this.store.classById(this.me()?.classId ?? ''));
  protected readonly isToday = computed(
    // getDay(): 0 là Chủ nhật, còn WEEKDAYS bắt đầu từ T2.
    () => !!this.classRoom()?.days.includes(WEEKDAYS[(new Date().getDay() + 6) % 7]),
  );
  protected readonly notices = computed(() => this.teaching.notices().slice(0, 3));
  protected readonly todo = computed(
    () =>
      this.teaching
        .homeworks()
        .filter((h) => h.classId === this.me()?.classId && !h.subs[DEMO_STUDENT_ID]).length,
  );
}
