import { Component, inject } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Student } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-marks',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Sổ điểm" [sub]="'Kiểm tra tháng {n}' | t: { n: month }" />
    <section class="card list">
      @for (s of school.students(); track s.id) {
        <div class="row">
          <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
          <div class="info">
            <h2 class="name">{{ s.name }}</h2>
            <p class="sub">{{ school.classById(s.classId)?.name }}</p>
          </div>
          @if (teaching.marks()[s.id]; as mark) {
            <span class="tag">{{ '{n} điểm' | t: { n: mark } }}</span>
          } @else {
            <span class="tag bad">{{ 'Chưa nhập' | t }}</span>
          }
          <div class="actions">
            @for (n of options; track n; let first = $first) {
              <button
                type="button"
                class="btn"
                [class.primary]="first"
                [attr.aria-label]="('{n} điểm' | t: { n: n }) + ': ' + s.name"
                (click)="set(s, n)"
              >
                {{ '{n} điểm' | t: { n: n } }}
              </button>
            }
          </div>
        </div>
      }
    </section>
  `,
})
export class Marks {
  protected readonly school = inject(SchoolStore);
  protected readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly options = [7, 8, 9, 10];
  protected readonly month = new Date().getMonth() + 1;

  protected set(student: Student, mark: number): void {
    this.teaching.setMark(student.id, mark);
    this.toast.show(this.i18n.t('Đã lưu điểm {name}.', { name: student.name }));
  }
}
