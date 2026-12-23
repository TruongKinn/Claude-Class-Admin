import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { I18n, TPipe } from '../core/i18n/i18n';
import { currentMonth } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Session } from '../core/session';
import { Toast } from '../core/toast';
import { Icon } from '../shared/icon';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-detail',
  imports: [ReactiveFormsModule, RouterLink, Icon, PageHeader, TPipe],
  template: `
    @if (student(); as s) {
      <app-page-header
        [heading]="'Học sinh {n}' | t: { n: s.name }"
        [sub]="className()"
        [back]="back()"
      />
      <div class="stack">
        <section class="card stats">
          <div>
            <b>{{ s.sessions }}</b><span>{{ 'Buổi T{n}' | t: { n: month } }}</span>
          </div>
          <div>
            <b>{{ s.present === null ? '-' : ((s.present ? 'Có' : 'Vắng') | t) }}</b
            ><span>{{ 'Buổi gần nhất' | t }}</span>
          </div>
          <div>
            <b>{{ (owes() ? 'Nợ' : 'Đủ') | t }}</b><span>{{ 'Học phí' | t }}</span>
          </div>
        </section>
        <form class="card form" (submit)="$event.preventDefault(); save(s.id)">
          <label class="field"
            >{{ 'Viết nhận xét mới' | t }}
            <input
              [formControl]="note"
              [placeholder]="'Tiến bộ, cần cố gắng...' | t"
              autocomplete="off"
            />
          </label>
          @if (error()) {
            <p class="error" role="alert">{{ 'Vui lòng nhập nhận xét.' | t }}</p>
          }
          <div class="actions">
            <button type="button" class="btn ai" (click)="suggest()">
              @if (!tenant.pro()) {
                <app-icon name="lock" [size]="16" />
              }
              {{ 'Gợi ý nhận xét bằng AI' | t }}
              @if (!tenant.pro()) {
                <span class="tag pro">Pro</span>
              }
            </button>
            <button type="submit" class="btn primary" [disabled]="action.busy()">
              {{ 'Gửi nhận xét' | t }}
            </button>
            <a class="btn" [routerLink]="['/students', s.id, 'report']">{{
              'Xem sổ liên lạc' | t
            }}</a>
          </div>
        </form>
        <section class="card">
          <h2 class="name">{{ 'Nhận xét' | t }}</h2>
          <p class="note">{{ (s.note ?? '' | t) || ('Chưa có nhận xét' | t) }}</p>
        </section>
      </div>
    } @else if (!store.students.loading()) {
      <app-page-header
        heading="Không tìm thấy học sinh"
        sub="Học sinh này không còn trong danh sách."
        [back]="back()"
      />
    }
  `,
  styles: `
    .note {
      margin-top: 6px;
      line-height: 1.6;
      overflow-wrap: anywhere;
    }
    .ai {
      gap: 6px;
    }
  `,
})
export class StudentDetail {
  protected readonly store = inject(SchoolStore);
  protected readonly tenant = inject(TenantStore);
  protected readonly action = new Action();
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  readonly studentId = input.required<string>();
  protected readonly month = currentMonth();
  /** Trang của chủ lớp và giáo viên; vai khác không xem được. */
  protected readonly student = computed(() => {
    const role = this.session.role();
    return role === 'owner' || role === 'teacher'
      ? this.store.studentById(this.studentId())
      : undefined;
  });
  protected readonly owes = computed(() => {
    const s = this.student();
    return s?.status === 'UNPAID' || s?.status === 'PENDING';
  });
  protected readonly className = computed(
    () => this.store.classById(this.student()?.classId ?? '')?.name ?? '',
  );
  protected readonly back = computed(() => {
    const role = this.session.role();
    const classId = this.student()?.classId;
    if (role === 'teacher') return classId ? `/teacher/classes/${classId}/attendance` : '/teacher';
    if (role === 'owner') return classId ? `/owner/classes/${classId}` : '/owner/classes';
    return `/${role}`;
  });
  protected readonly note = new FormControl('', { nonNullable: true });
  protected readonly error = signal(false);

  constructor() {
    void this.store.students.reload();
    void this.store.classes.reload();
  }

  /** Gợi ý câu mẫu theo số buổi vắng, chạy ngay trên máy. */
  protected suggest(): void {
    const s = this.student();
    if (!s) return;
    if (!this.tenant.pro()) {
      if (this.session.role() === 'owner') this.router.navigateByUrl('/owner/plan');
      else this.toast.show(this.i18n.t('Chủ lớp cần nâng cấp Pro.'));
      return;
    }
    const text = s.missed
      ? '{n} cần đi học đều hơn để không hổng kiến thức.'
      : '{n} đi học đều, tiếp thu tốt. Nên luyện thêm bài nâng cao.';
    this.note.setValue(this.i18n.t(text, { n: s.name }));
  }

  protected async save(id: string): Promise<void> {
    const note = this.note.value.trim();
    this.error.set(!note);
    if (!note) return;
    if (await this.action.run(() => this.store.setNote(id, note))) {
      this.note.reset();
      this.toast.show(this.i18n.t('Đã lưu nhận xét.'));
    }
  }
}
