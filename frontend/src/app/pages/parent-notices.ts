import { Component, computed, inject } from '@angular/core';
import { I18n, TPipe } from '../core/i18n/i18n';
import { TeachingStore } from '../core/teaching.store';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-parent-notices',
  imports: [PageHeader, TPipe],
  template: `
    <app-page-header heading="Thông báo" [sub]="count()" />
    <section class="card list">
      @for (notice of teaching.notices(); track $index) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ text(notice) }}</h2>
            <p class="sub">{{ 'Từ lớp học' | t }}</p>
          </div>
        </div>
      }
    </section>
  `,
})
export class ParentNotices {
  private readonly i18n = inject(I18n);
  protected readonly teaching = inject(TeachingStore);
  private readonly total = computed(() => this.teaching.notices().length);

  protected count(): string {
    return this.i18n.t('{n} tin', { n: this.total() });
  }

  /** Thông báo do hệ thống sinh ra có chứa ngày nên dịch theo mẫu. */
  protected text(notice: string): string {
    const leave = /^Đơn xin nghỉ ngày (.+): (đã duyệt|từ chối)\.$/.exec(notice);
    if (!leave) return this.i18n.t(notice);
    return this.i18n.t(`Đơn xin nghỉ ngày {d}: ${leave[2]}.`, { d: leave[1] });
  }
}
