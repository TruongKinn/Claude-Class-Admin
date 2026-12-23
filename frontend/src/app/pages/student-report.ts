import { TeachingStore } from '../core/teaching.store';
import { TenantStore } from '../core/tenant.store';
import { Component, computed, inject, input } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';
import { currentMonth } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Session } from '../core/session';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-student-report',
  imports: [PageHeader, TPipe],
  template: `
    @if (student(); as s) {
      <app-page-header heading="Sổ liên lạc" sub="Bản gửi phụ huynh" [back]="back()" />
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
        <p class="note">{{ s.note || 'Chưa có nhận xét' | t }}</p>
      </section>
    } @else if (!store.students.loading()) {
      <app-page-header
        heading="Không tìm thấy học sinh"
        sub="Học sinh này không còn trong danh sách."
        [back]="back()"
      />
    }
  `,
  styles: `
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
  protected readonly store = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  private readonly session = inject(Session);
  readonly studentId = input.required<string>();
  protected readonly role = this.session.role;
  protected readonly month = currentMonth();
  /** Máy chủ chỉ trả về học sinh người này được xem. */
  protected readonly student = computed(() => this.store.studentById(this.studentId()));
  protected readonly className = computed(
    () => this.store.classById(this.student()?.classId ?? '')?.name ?? '',
  );
  protected readonly mark = computed(
    () => this.teaching.marks()[this.studentId()] as number | undefined,
  );
  protected readonly owes = computed(() => {
    const status = this.student()?.status;
    return status === 'UNPAID' || status === 'PENDING';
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

  constructor() {
    void this.store.students.reload();
    void this.store.classes.reload();
    void this.teaching.markList.reload();
  }
}
