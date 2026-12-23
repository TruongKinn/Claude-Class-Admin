import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatSchedule } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-class-list',
  imports: [RouterLink, PageHeader],
  template: `
    <app-page-header heading="Lớp học" [sub]="store.classes().length + ' lớp'">
      <a class="btn primary" routerLink="/owner/classes/new">+ Thêm lớp</a>
    </app-page-header>
    <section class="card list">
      @for (c of store.classes(); track c.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ c.name }}</h2>
            <p class="sub">{{ schedule(c) }}, {{ c.teacher }}</p>
          </div>
          <span class="tag">{{ store.studentsOf(c.id).length }} học sinh</span>
          <div class="actions">
            <a
              class="btn primary"
              [routerLink]="['/owner/classes', c.id]"
              [attr.aria-label]="'Chi tiết lớp ' + c.name"
              >Chi tiết</a
            >
          </div>
        </div>
      }
    </section>
  `,
})
export class ClassList {
  protected readonly store = inject(SchoolStore);
  protected readonly schedule = formatSchedule;
}
