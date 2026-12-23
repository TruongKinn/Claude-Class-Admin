import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { WEEKDAYS, today } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore, submissionOf } from '../core/teaching.store';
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
                {{ c.teacherName }}
              </p>
            </div>
            <div class="actions">
              <a class="btn primary" routerLink="/student/hw">{{ 'Xem bài tập' | t }}</a>
            </div>
          </div>
        }
        @for (n of notices(); track n.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ n.body | t }}</h2>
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
  protected readonly me = this.store.child;
  protected readonly classRoom = computed(() => this.store.classById(this.me()?.classId ?? ''));
  protected readonly isToday = computed(() => {
    // getUTCDay(): 0 là Chủ nhật, còn WEEKDAYS bắt đầu từ T2.
    const weekday = WEEKDAYS[(new Date(today()).getUTCDay() + 6) % 7];
    return !!this.classRoom()?.days.includes(weekday);
  });
  protected readonly notices = computed(() => this.teaching.notices.value().slice(0, 3));
  protected readonly todo = computed(() => {
    const me = this.me();
    return this.teaching.homeworks
      .value()
      .filter((h) => h.classId === me?.classId && !submissionOf(h, me.id)).length;
  });

  constructor() {
    void this.store.students.reload();
    void this.store.classes.reload();
    void this.teaching.homeworks.reload();
    void this.teaching.notices.reload();
  }
}
