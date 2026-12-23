import { Action } from '../core/action';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { today } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-attendance',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    @if (classRoom(); as c) {
      <app-page-header heading="Điểm danh" [sub]="c.name" back="/teacher">
        <button
          type="button"
          class="btn primary"
          [disabled]="!students().length || !ready() || action.busy()"
          (click)="save()"
        >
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
                <p class="sub">{{ (s.note ?? '' | t) || ('Chưa có nhận xét' | t) }}</p>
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
    } @else if (!store.classes.loading()) {
      <app-page-header
        heading="Không tìm thấy lớp"
        sub="Lớp này không còn trong danh sách."
        back="/teacher"
      />
    }
  `,
})
export class Attendance {
  protected readonly store = inject(SchoolStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  readonly classId = input.required<string>();
  private readonly date = today();
  protected readonly classRoom = computed(() => this.store.classById(this.classId()));
  protected readonly students = computed(() => this.store.studentsOf(this.classId()));
  /** Đã lấy được kết quả của buổi này; chưa có thì không cho lưu đè. */
  protected readonly ready = signal(false);
  /** Bản nháp: chỉ gửi đi khi bấm lưu. */
  protected readonly absent = signal<ReadonlySet<string>>(new Set());

  constructor() {
    void this.store.classes.reload();
    void this.store.students.reload();
    effect(() => {
      const classId = this.classId();
      untracked(() => void this.load(classId));
    });
  }

  private async load(classId: string): Promise<void> {
    this.ready.set(false);
    this.absent.set(new Set());
    try {
      const sheet = await this.store.attendance(classId, this.date);
      if (classId !== this.classId()) return;
      this.absent.set(new Set(sheet.records.filter((r) => !r.present).map((r) => r.studentId)));
      this.ready.set(true);
    } catch {
      // Lỗi đã hiện bằng Toast.
    }
  }

  protected toggle(id: string): void {
    this.absent.update((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  protected async save(): Promise<void> {
    const here = new Set(this.students().map((s) => s.id));
    const absent = [...this.absent()].filter((id) => here.has(id));
    const done = await this.action.run(() =>
      this.store.saveAttendance(this.classId(), this.date, absent),
    );
    if (done) this.toast.show(this.i18n.t('Đã lưu buổi học.'));
  }
}
