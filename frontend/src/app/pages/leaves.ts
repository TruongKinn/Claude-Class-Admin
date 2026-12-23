import { Action } from '../core/action';
import { Component, computed, inject } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import { formatDate } from '../core/models';
import { LeaveStatus, TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

const LABEL: Record<LeaveStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
};

@Component({
  selector: 'app-leaves',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Đơn xin nghỉ" [sub]="sub()" />
    @if (teaching.leaves.value().length) {
      <section class="card list">
        @for (l of teaching.leaves.value(); track l.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ l.studentName }}, {{ date(l.date) }}</h2>
              <p class="sub">{{ l.reason }}</p>
            </div>
            <span class="tag" [class.good]="l.status === 'APPROVED'">{{
              label[l.status] | t
            }}</span>
            @if (l.status === 'PENDING') {
              <div class="actions">
                <button
                  type="button"
                  class="btn primary"
                  [disabled]="action.busy()"
                  [attr.aria-label]="'Duyệt đơn của {n}' | t: { n: l.studentName }"
                  (click)="decide(l.id, true)"
                >
                  {{ 'Duyệt' | t }}
                </button>
                <button
                  type="button"
                  class="btn"
                  [disabled]="action.busy()"
                  [attr.aria-label]="'Từ chối đơn của {n}' | t: { n: l.studentName }"
                  (click)="decide(l.id, false)"
                >
                  {{ 'Từ chối' | t }}
                </button>
              </div>
            }
          </div>
        }
      </section>
    }
  `,
})
export class Leaves {
  protected readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly label = LABEL;
  protected readonly date = formatDate;
  protected readonly sub = computed(() => {
    const n = this.teaching.leaves.value().length;
    return n ? this.i18n.t('{n} đơn', { n }) : 'Chưa có đơn.';
  });

  constructor() {
    void this.teaching.leaves.reload();
  }

  protected async decide(id: string, approve: boolean): Promise<void> {
    if (await this.action.run(() => this.teaching.decideLeave(id, approve))) {
      this.toast.show(this.i18n.t(approve ? 'Đã duyệt.' : 'Từ chối.'));
    }
  }
}
