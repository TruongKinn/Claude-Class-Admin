import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { DEMO_STUDENT_ID, unpaidSessions } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Session } from '../core/session';
import { TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { Icon } from '../shared/icon';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-report',
  imports: [Icon, PageHeader, TPipe],
  template: `
    @if (student(); as s) {
      <app-page-header heading="Sổ liên lạc" sub="Bản gửi phụ huynh" [back]="back()">
        @if (role() === 'owner') {
          <button type="button" class="btn primary send" (click)="sendZalo()">
            @if (!center.pro()) {
              <app-icon name="lock" [size]="16" />
            }
            {{ 'Gửi phụ huynh qua Zalo' | t }}
          </button>
        } @else if (role() === 'teacher') {
          <button type="button" class="btn primary" (click)="send()">
            {{ 'Gửi phụ huynh' | t }}
          </button>
        }
      </app-page-header>
      <section class="card narrow sheet">
        <div class="head">
          <div>
            <p class="sub">{{ 'Sổ liên lạc tháng {n}' | t: { n: month } }}</p>
            <h2>{{ s.name }}</h2>
            <p>{{ className() }}</p>
          </div>
          <span class="stamp" [class.good]="!owes()" [class.bad]="owes()">{{
            stampText() | t
          }}</span>
        </div>
        <dl>
          <div>
            <dt>{{ 'Số buổi đi học' | t }}</dt>
            <dd>{{ '{n} buổi' | t: { n: s.sessions - (s.missed ?? 0) } }}</dd>
          </div>
          <div>
            <dt>{{ 'Số buổi vắng' | t }}</dt>
            <dd>{{ '{n} buổi' | t: { n: s.missed ?? 0 } }}</dd>
          </div>
          <div>
            <dt>{{ 'Điểm kiểm tra' | t }}</dt>
            <dd>
              {{ mark() === undefined ? ('Chưa có' | t) : ('{n} điểm' | t: { n: mark()! }) }}
            </dd>
          </div>
        </dl>
        <p class="sub">{{ 'Nhận xét của giáo viên' | t }}</p>
        <p class="note">{{ s.note || 'Con đi học đều, thầy cô sẽ nhận xét thêm.' | t }}</p>
      </section>
    } @else {
      <app-page-header
        heading="Không tìm thấy học sinh"
        sub="Học sinh này không còn trong danh sách."
        [back]="back()"
      />
    }
  `,
  styles: `
    .send {
      gap: 6px;
    }
    .sheet {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }
    h2 {
      font-size: 24px;
    }
    dl {
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    dl div {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--line);
    }
    dd {
      margin: 0;
      font-weight: 700;
    }
    .note {
      line-height: 1.7;
      overflow-wrap: anywhere;
    }
  `,
})
export class StudentReport {
  private readonly store = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  protected readonly center = inject(CenterStore);
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  readonly studentId = input.required<string>();
  protected readonly role = this.session.role;
  protected readonly month = new Date().getMonth() + 1;
  /** Phụ huynh và học sinh chỉ xem được sổ của học sinh mẫu. */
  protected readonly student = computed(() => {
    const role = this.role();
    const allowed = role === 'owner' || role === 'teacher' || this.studentId() === DEMO_STUDENT_ID;
    return allowed ? this.store.studentById(this.studentId()) : undefined;
  });
  protected readonly className = computed(
    () => this.store.classById(this.student()?.classId ?? '')?.name ?? '',
  );
  protected readonly mark = computed(
    () => this.teaching.marks()[this.studentId()] as number | undefined,
  );
  protected readonly owes = computed(() => {
    const s = this.student();
    return !!s && unpaidSessions(s) > 0;
  });
  protected readonly stampText = computed(() => {
    if (this.role() === 'parent') return this.owes() ? 'Chưa đóng' : 'Đã đóng';
    return this.owes() ? 'Chưa thu' : 'Đã thu';
  });
  protected readonly back = computed(() => {
    const role = this.role();
    if ((role === 'owner' || role === 'teacher') && this.student())
      return `/students/${this.studentId()}`;
    return `/${role}`;
  });

  protected sendZalo(): void {
    if (!this.center.pro()) {
      this.router.navigateByUrl('/owner/plan');
      return;
    }
    this.toast.show(this.i18n.t('Đã gửi sổ liên lạc (giả lập).'));
  }

  protected send(): void {
    this.teaching.notify(`Sổ liên lạc tháng ${this.month} đã có.`);
    this.toast.show(this.i18n.t('Đã gửi sổ liên lạc (giả lập).'));
  }
}
