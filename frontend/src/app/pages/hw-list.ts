import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { formatDate } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Homework, TeachingStore, isGraded } from '../core/teaching.store';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-hw-list',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    <app-page-header
      heading="Bài tập"
      [sub]="'{n} bài đã giao' | t: { n: teaching.homeworks.value().length }"
    >
      @if (firstClass(); as c) {
        <a class="btn primary" [routerLink]="['/teacher/classes', c.id, 'hw', 'new']">{{
          '+ Giao bài mới' | t
        }}</a>
      }
    </app-page-header>
    <section class="card list">
      @for (h of teaching.homeworks.value(); track h.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ h.title | t }}</h2>
            <p class="sub">
              {{ store.classById(h.classId)?.name }}, {{ 'hạn {d}' | t: { d: date(h.due) } }}
            </p>
          </div>
          <span class="tag">{{ '{n} chờ chấm' | t: { n: waiting(h) } }}</span>
          <div class="actions">
            <a
              class="btn primary"
              [routerLink]="['/teacher/hw', h.id, 'grade']"
              [attr.aria-label]="'Chấm bài {n}' | t: { n: h.title }"
              >{{ 'Chấm bài' | t }}</a
            >
          </div>
        </div>
      } @empty {
        <p class="row sub">
          {{ (teaching.homeworks.loading() ? 'Đang tải…' : 'Chưa giao bài nào.') | t }}
        </p>
      }
    </section>
  `,
})
export class HwList {
  protected readonly store = inject(SchoolStore);
  protected readonly teaching = inject(TeachingStore);
  protected readonly date = formatDate;
  protected readonly firstClass = computed(() => this.store.classes.value()[0]);

  constructor() {
    void this.store.classes.reload();
    void this.teaching.homeworks.reload();
  }

  protected waiting(h: Homework): number {
    return h.submissions.filter((s) => !isGraded(s)).length;
  }
}
