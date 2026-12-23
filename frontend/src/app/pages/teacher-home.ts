import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { formatSchedule } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Theme } from '../core/theme';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-teacher-home',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    <app-page-header heading="Lịch dạy" [sub]="today()" />
    <div class="stack">
      @if (next(); as n) {
        <section class="hero">
          <p class="label">{{ 'Lớp tiếp theo' | t }}</p>
          <p class="amount">{{ n.time }}</p>
          <p class="label">{{ n.name }}{{ room() ? ', ' + (room() | t).toLowerCase() : '' }}</p>
          <div class="actions">
            <a class="btn accent" [routerLink]="['/teacher/classes', n.id, 'attendance']">{{
              'Điểm danh ngay' | t
            }}</a>
          </div>
        </section>
      }
      <section class="card list">
        @for (c of store.classes.value(); track c.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ c.name }}</h2>
              <p class="sub">{{ schedule(c) }}</p>
            </div>
            <div class="actions">
              <a
                class="btn primary"
                [routerLink]="['/teacher/classes', c.id, 'attendance']"
                [attr.aria-label]="'Điểm danh lớp {n}' | t: { n: c.name }"
                >{{ 'Điểm danh' | t }}</a
              >
              <a
                class="btn"
                [routerLink]="['/teacher/classes', c.id, 'hw', 'new']"
                [attr.aria-label]="'Giao bài cho lớp {n}' | t: { n: c.name }"
                >{{ 'Giao bài' | t }}</a
              >
            </div>
          </div>
        }
      </section>
    </div>
  `,
})
export class TeacherHome {
  protected readonly store = inject(SchoolStore);
  private readonly center = inject(CenterStore);
  private readonly theme = inject(Theme);
  protected readonly schedule = formatSchedule;
  protected readonly next = computed(() => this.store.classes.value()[0]);
  protected readonly room = computed(
    () => this.center.slots.value().find((s) => s.classId === this.next()?.id)?.room ?? '',
  );
  protected readonly today = computed(() =>
    new Intl.DateTimeFormat(this.theme.appearance().lang === 'en' ? 'en-GB' : 'vi-VN', {
      weekday: 'long',
      day: 'numeric',
      month: 'numeric',
    }).format(),
  );

  constructor() {
    void this.store.classes.reload();
    void this.center.slots.reload();
  }
}
