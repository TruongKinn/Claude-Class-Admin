import { Component, computed, inject } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';
import { LeaveStatus, TeachingStore } from '../core/teaching.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

const LABEL: Record<LeaveStatus, string> = {
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
};

@Component({
  selector: 'app-leaves',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Đơn xin nghỉ" [sub]="sub()" />
    @if (teaching.leaves().length) {
      <section class="card list">
        @for (l of teaching.leaves(); track l.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ name(l.studentId) }}, {{ l.date }}</h2>
              <p class="sub">{{ l.reason }}</p>
            </div>
            <span class="tag" [class.good]="l.status === 'approved'">{{
              label[l.status] | t
            }}</span>
            @if (l.status === 'pending') {
              <div class="actions">
                <button
                  type="button"
                  class="btn primary"
                  [attr.aria-label]="'Duyệt đơn của {n}' | t: { n: name(l.studentId) }"
                  (click)="decide(l.id, 'approved')"
                >
                  {{ 'Duyệt' | t }}
                </button>
                <button
                  type="button"
                  class="btn"
                  [attr.aria-label]="'Từ chối đơn của {n}' | t: { n: name(l.studentId) }"
                  (click)="decide(l.id, 'rejected')"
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
  private readonly store = inject(SchoolStore);
  protected readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly label = LABEL;
  protected readonly sub = computed(() => {
    const n = this.teaching.leaves().length;
    return n ? this.i18n.t('{n} đơn', { n }) : 'Chưa có đơn. Vào vai phụ huynh để gửi thử.';
  });

  protected name(studentId: string): string {
    return this.store.studentById(studentId)?.name ?? '';
  }

  protected decide(id: string, status: 'approved' | 'rejected'): void {
    this.teaching.decideLeave(id, status);
    this.toast.show(this.i18n.t(LABEL[status] + '.'));
  }
}
