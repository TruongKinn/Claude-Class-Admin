import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { formatSchedule } from '../core/models';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-report03',
  imports: [ReactiveFormsModule, PageHeader, TPipe],
  template: `
    <app-page-header
      heading="Báo cáo hiệu trưởng"
      sub="Mẫu số 03, cho giáo viên đang dạy ở trường"
    />
    <div class="stack">
      <form class="card fields" (submit)="$event.preventDefault(); send()">
        <label class="field"
          >{{ 'Quan hệ với người đứng tên đăng ký kinh doanh' | t }}
          <input
            [formControl]="relation"
            [placeholder]="'Không có quan hệ / là người thân...' | t"
            autocomplete="off"
          />
        </label>
        <button type="submit" class="btn primary" [disabled]="action.busy()">
          {{ (tenant.pro() ? 'Đánh dấu đã gửi hiệu trưởng' : 'Tạo báo cáo (cần gói Pro)') | t }}
        </button>
        @if (error()) {
          <p class="error" role="alert">{{ 'Vui lòng nhập đủ thông tin.' | t }}</p>
        }
      </form>
      <section class="card list">
        @for (line of lines(); track line.title) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ line.title | t }}</h2>
              <p class="sub">{{ line.value | t }}</p>
            </div>
          </div>
        }
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Trạng thái' | t }}</h2>
            <p class="sub">{{ 'Cập nhật lại khi nội dung thay đổi' | t }}</p>
          </div>
          <span class="tag" [class.good]="sent()" [class.bad]="!sent()">{{
            (sent() ? 'Đã gửi' : 'Chưa gửi') | t
          }}</span>
        </div>
      </section>
    </div>
  `,
  styles: `
    .fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      align-items: end;
    }
    .error {
      grid-column: 1 / -1;
    }
    @media (max-width: 860px) {
      .fields {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
})
export class Report03 {
  private readonly center = inject(CenterStore);
  protected readonly tenant = inject(TenantStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly relation = new FormControl('', { nonNullable: true });
  protected readonly error = signal(false);
  protected readonly sent = computed(() => this.center.report03.value()?.sent ?? false);
  protected readonly lines = computed(() => {
    const report = this.center.report03.value();
    const mine = report?.classes ?? [];
    return [
      { title: 'Môn dạy thêm', value: mine.map((c) => c.name).join(', ') },
      { title: 'Địa điểm', value: report?.place || 'Chủ lớp chưa điền' },
      { title: 'Hình thức', value: report?.mode ?? '' },
      { title: 'Thời gian', value: mine.map(formatSchedule).join('; ') },
    ];
  });

  constructor() {
    void this.center.report03.reload();
  }

  protected async send(): Promise<void> {
    if (!this.tenant.pro()) {
      this.toast.show(this.i18n.t('Chủ lớp cần nâng cấp Pro.'));
      return;
    }
    const relation = this.relation.value.trim();
    this.error.set(!relation);
    if (!relation) return;
    if (await this.action.run(() => this.center.sendReport03(relation))) {
      this.toast.show(this.i18n.t('Đã ghi nhận báo cáo.'));
    }
  }
}
