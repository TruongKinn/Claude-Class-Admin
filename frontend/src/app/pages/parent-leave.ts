import { Component, computed, inject, signal } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import { DEMO_STUDENT_ID } from '../core/models';
import { LeaveStatus, TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

const STATUS: Record<LeaveStatus, { label: string; tone: string }> = {
  pending: { label: 'Chờ duyệt', tone: '' },
  approved: { label: 'Đã duyệt', tone: 'good' },
  rejected: { label: 'Từ chối', tone: 'bad' },
};

@Component({
  selector: 'app-parent-leave',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Xin nghỉ" sub="Gửi cho giáo viên" />
    <div class="stack">
      <form class="card" (submit)="send($event)">
        <label class="field"
          >{{ 'Ngày nghỉ' | t }}
          <input
            name="date"
            placeholder="25/12"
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
        <button type="submit" class="btn primary">{{ 'Gửi đơn' | t }}</button>
      </form>
      @if (leaves().length) {
        <section class="card list">
          @for (leave of leaves(); track leave.id) {
            <div class="row">
              <div class="info">
                <h2 class="name">{{ 'Nghỉ ngày {d}' | t: { d: leave.date } }}</h2>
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
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);

  protected readonly status = STATUS;
  protected readonly date = signal('');
  protected readonly reason = signal('');
  protected readonly leaves = computed(() =>
    this.teaching.leaves().filter((l) => l.studentId === DEMO_STUDENT_ID),
  );

  protected send(event: Event): void {
    event.preventDefault();
    const date = this.date().trim();
    const reason = this.reason().trim();
    if (!date || !reason) {
      this.toast.show(this.i18n.t('Vui lòng nhập đủ thông tin.'));
      return;
    }
    this.teaching.requestLeave(DEMO_STUDENT_ID, date, reason);
    this.date.set('');
    this.reason.set('');
    this.toast.show(this.i18n.t('Đã gửi đơn.'));
  }
}
