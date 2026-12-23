import { ChildPicker } from '../shared/child-picker';
import { Action } from '../core/action';
import { Component, computed, inject, signal } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import { formatDate, today } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { LeaveStatus, TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

const STATUS: Record<LeaveStatus, { label: string; tone: string }> = {
  PENDING: { label: 'Chờ duyệt', tone: '' },
  APPROVED: { label: 'Đã duyệt', tone: 'good' },
  REJECTED: { label: 'Từ chối', tone: 'bad' },
};

const DAY = 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-parent-leave',
  imports: [ChildPicker, PageHeader, TPipe],
  template: `
    <app-page-header heading="Xin nghỉ" sub="Gửi cho giáo viên" />
    <div class="stack">
      <app-child-picker />
      <form class="card" (submit)="send($event)">
        <label class="field"
          >{{ 'Ngày nghỉ' | t }}
          <input
            name="date"
            type="date"
            [min]="min"
            [max]="max"
            [value]="date()"
            (input)="date.set($any($event.target).value)"
          />
        </label>
        <label class="field"
          >{{ 'Lý do' | t }}
          <input
            name="reason"
            [placeholder]="'Bận việc gia đình' | t"
            [value]="reason()"
            (input)="reason.set($any($event.target).value)"
          />
        </label>
        <button type="submit" class="btn primary" [disabled]="action.busy()">
          {{ 'Gửi đơn' | t }}
        </button>
      </form>
      @if (leaves().length) {
        <section class="card list">
          @for (leave of leaves(); track leave.id) {
            <div class="row">
              <div class="info">
                <h2 class="name">{{ 'Nghỉ ngày {d}' | t: { d: format(leave.date) } }}</h2>
                <p class="sub">{{ leave.reason }}</p>
              </div>
              <span class="tag" [class]="status[leave.status].tone">{{
                status[leave.status].label | t
              }}</span>
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: `
    form {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      padding: 18px;
    }
    @media (max-width: 860px) {
      form {
        grid-template-columns: minmax(0, 1fr);
        padding: 0;
        border: 0;
        background: none;
      }
      form input {
        background: var(--surface);
      }
      form button {
        min-height: 52px;
        font-size: 15px;
      }
    }
  `,
})
export class ParentLeave {
  private readonly teaching = inject(TeachingStore);
  private readonly school = inject(SchoolStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();

  protected readonly status = STATUS;
  protected readonly format = formatDate;
  /** Máy chủ nhận từ 30 ngày trước đến một năm sau. */
  protected readonly min = today(new Date(Date.now() - 30 * DAY));
  protected readonly max = today(new Date(Date.now() + 365 * DAY));
  protected readonly date = signal('');
  protected readonly reason = signal('');
  protected readonly leaves = computed(() =>
    this.teaching.leaves.value().filter((l) => l.studentId === this.school.child()?.id),
  );

  constructor() {
    void this.school.students.reload();
    void this.teaching.leaves.reload();
  }

  protected async send(event: Event): Promise<void> {
    event.preventDefault();
    const studentId = this.school.child()?.id;
    const date = this.date();
    const reason = this.reason().trim();
    if (!studentId || !date || !reason) {
      this.toast.show(this.i18n.t('Vui lòng nhập đủ thông tin.'));
      return;
    }
    if (await this.action.run(() => this.teaching.requestLeave(studentId, date, reason))) {
      this.date.set('');
      this.reason.set('');
      this.toast.show(this.i18n.t('Đã gửi đơn.'));
    }
  }
}
