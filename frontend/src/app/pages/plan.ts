import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { formatMoney } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-plan',
  imports: [PageHeader, RouterLink, TPipe],
  template: `
    <app-page-header heading="Gói Pro" sub="Giá ví dụ">
      @if (!center.pro()) {
        <a class="btn primary" routerLink="/owner/checkout">{{ 'Nâng cấp Pro' | t }}</a>
      }
    </app-page-header>
    <div class="stack">
      @if (!center.pro()) {
        <section class="hero">
          <p class="label">{{ 'Đang chờ thu' | t }}</p>
          <p class="amount">{{ money(school.outstanding()) }}</p>
          <p class="label">{{ 'Một khoản học phí đã lớn hơn phí Pro cả tháng' | t }}</p>
          <div class="actions">
            <button type="button" class="btn accent" (click)="trial()">
              {{ 'Dùng thử 14 ngày' | t }}
            </button>
          </div>
        </section>
      }
      <section class="card list">
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Đáng tiền nhất: hồ sơ dạy thêm' | t }}</h2>
            <p class="sub">
              {{ 'Đăng trang công khai, in bảng niêm yết, báo cáo giáo viên' | t }}
            </p>
          </div>
        </div>
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Miễn phí, 0đ' | t }}</h2>
            <p class="sub">
              {{ 'Tối đa 2 lớp, điểm danh, học phí, xin nghỉ, báo phụ huynh' | t }}
            </p>
          </div>
          @if (!center.pro()) {
            <span class="tag">{{ 'Đang dùng' | t }}</span>
          }
        </div>
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Pro, 500.000đ / tháng' | t }}</h2>
            <p class="sub">
              {{
                'Nhắc nợ một chạm, tự đối soát, cảnh báo nghỉ học, nhận xét AI, gửi sổ liên lạc, tuyển sinh, lương, thu chi, đề thi, không giới hạn lớp'
                  | t
              }}
            </p>
          </div>
          @if (center.pro()) {
            <span class="tag">{{ 'Đang dùng' | t }}</span>
          }
        </div>
        <div class="row">
          <div class="info">
            <h2 class="name">{{ 'Giao diện đẹp và tùy chỉnh' | t }}</h2>
            <p class="sub">
              {{ 'Năm theme cao cấp, chọn màu, font, bo góc và bố cục trang chủ' | t }}
            </p>
          </div>
          <div class="actions">
            <a class="btn" routerLink="/appearance">{{ 'Xem thử theme' | t }}</a>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class Plan {
  protected readonly center = inject(CenterStore);
  protected readonly school = inject(SchoolStore);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  protected readonly money = formatMoney;

  protected trial(): void {
    this.center.upgrade(false);
    this.toast.show('Đã bật dùng thử Pro (demo).');
    this.router.navigateByUrl('/owner');
  }
}
