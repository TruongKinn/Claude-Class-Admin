import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { formatSchedule } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { PageHeader } from '../shared/page-header';
import { OWNER_TABLE } from './owner-table';

@Component({
  selector: 'app-class-list',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    <app-page-header heading="Lớp học" [sub]="'{n} lớp' | t: { n: store.classes.value().length }">
      <a class="btn primary" routerLink="/owner/classes/new">{{ '+ Thêm lớp' | t }}</a>
    </app-page-header>
    <section class="card list table">
      @for (c of store.classes.value(); track c.id) {
        <div class="row">
          <h2 class="name">{{ c.name | t }}</h2>
          <p class="sub">{{ schedule(c) }}, {{ c.teacherName ?? '' | t }}</p>
          <span class="mark"
            ><span class="tag">{{ '{n} HS' | t: { n: c.studentCount } }}</span></span
          >
          <div class="actions">
            <a
              class="btn primary"
              [routerLink]="['/owner/classes', c.id]"
              [attr.aria-label]="'Chi tiết lớp {n}' | t: { n: c.name }"
              >{{ 'Chi tiết' | t }}</a
            >
          </div>
        </div>
      }
    </section>
  `,
  styles: OWNER_TABLE,
})
export class ClassList {
  protected readonly store = inject(SchoolStore);
  protected readonly schedule = formatSchedule;

  constructor() {
    void this.store.classes.reload();
  }
}
