import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-attendance',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    @if (classRoom(); as c) {
      <app-page-header heading="Điểm danh" [sub]="c.name" back="/teacher">
        <button type="button" class="btn primary" [disabled]="!students().length" (click)="save()">
          {{ 'Lưu và báo phụ huynh' | t }}
        </button>
      </app-page-header>
      <div class="stack">
        <section class="card stats">
          <div>
            <b>{{ students().length }}</b><span>{{ 'Sĩ số' | t }}</span>
          </div>
          <div>
            <b>{{ students().length - absent().size }}</b><span>{{ 'Có mặt' | t }}</span>
          </div>
          <div>
            <b>{{ absent().size }}</b><span>{{ 'Vắng' | t }}</span>
          </div>
        </section>
        <section class="card list">
          @for (s of students(); track s.id) {
            <div class="row">
              <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
              <div class="info">
                <h2 class="name">{{ s.name }}</h2>
                <p class="sub">{{ (s.note | t) || ('Chưa có nhận xét' | t) }}</p>
              </div>
              <span class="tag">{{ (absent().has(s.id) ? 'Vắng' : 'Có mặt') | t }}</span>
              <div class="actions">
                <button
                  type="button"
                  class="btn primary"
                  [attr.aria-label]="
                    ((absent().has(s.id) ? 'Đánh có mặt' : 'Đánh vắng') | t) + ': ' + s.name
                  "
                  (click)="toggle(s.id)"
                >
                  {{ (absent().has(s.id) ? 'Đánh có mặt' : 'Đánh vắng') | t }}
                </button>
                <a
                  class="btn"
                  [routerLink]="['/students', s.id]"
                  [attr.aria-label]="'Hồ sơ của {n}' | t: { n: s.name }"
                  >{{ 'Hồ sơ' | t }}</a
                >
              </div>
            </div>
          } @empty {
            <p class="row sub">{{ 'Lớp chưa có học sinh.' | t }}</p>
          }
        </section>
      </div>
    } @else {
      <app-page-header
        heading="Không tìm thấy lớp"
        sub="Lớp này không còn trong danh sách."
        back="/teacher"
      />
    }
  `,
  styles: '.btn:disabled { opacity: 0.5; cursor: default; }',
})
export class Attendance {
  private readonly store = inject(SchoolStore);
  private readonly toast = inject(Toast);
  private readonly teaching = inject(TeachingStore);
  private readonly i18n = inject(I18n);
  readonly classId = input.required<string>();
  protected readonly classRoom = computed(() => this.store.classById(this.classId()));
  protected readonly students = computed(() => this.store.studentsOf(this.classId()));
  /** Bản nháp: chỉ ghi vào dữ liệu khi bấm lưu. */
  protected readonly absent = linkedSignal<ReadonlySet<string>>(
    () =>
      new Set(
        this.students()
          .filter((s) => !s.present)
          .map((s) => s.id),
      ),
  );

  protected toggle(id: string): void {
    this.absent.update((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  protected save(): void {
    this.store.saveAttendance(this.classId(), this.absent());
    const day = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit' }).format();
    this.teaching.notify(`${this.classRoom()?.name}: đã điểm danh buổi ${day}.`);
    this.toast.show(this.i18n.t('Đã lưu buổi học (demo).'));
  }
}
