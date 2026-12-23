import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { Icon } from '../shared/icon';
import { CTA, DISPLAY, SECTION } from './landing-styles';

/** Hai gói giá. */
@Component({
  selector: 'app-landing-pricing',
  imports: [Icon, RouterLink, TPipe],
  template: `
    <div class="wrap">
      <h2 class="title">{{ 'Bắt đầu miễn phí, trả tiền khi lớp đông lên' | t }}</h2>
      <div class="plans">
        @for (plan of plans; track plan.name) {
          <div class="plan" [class.pro]="plan.pro">
            <h3>{{ plan.name | t }}</h3>
            <div>
              <div class="price">{{ plan.price | t }}</div>
              <div class="per">{{ plan.per | t }}</div>
            </div>
            <ul>
              @for (feature of plan.features; track feature) {
                <li>
                  <app-icon name="check" [size]="18" />
                  <span>{{ feature | t }}</span>
                </li>
              }
            </ul>
            <a
              class="btn cta"
              [class.primary]="plan.pro"
              routerLink="/login"
              [queryParams]="{ register: 1 }"
              >{{ plan.action | t }}</a
            >
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    SECTION,
    CTA,
    `
      .plans {
        display: flex;
        flex-wrap: wrap;
        gap: 20px;
      }
      .plan {
        flex: 1 1 340px;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 20px;
        padding: 32px;
        border: 1px solid var(--line);
        border-radius: 24px;
        background: var(--surface);
      }
      .plan.pro {
        border: 2px solid var(--pri);
      }
      h3 {
        font-size: 18px;
      }
      .price {
        font-family: ${DISPLAY};
        font-size: 44px;
        font-weight: 800;
        line-height: 1.15;
      }
      .per {
        font-size: 14px;
        color: var(--muted);
      }
      ul {
        flex: 1;
        margin: 0;
        padding: 0;
        list-style: none;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      li {
        display: flex;
        gap: 10px;
        align-items: flex-start;
        font-size: 15px;
        line-height: 1.55;
      }
      app-icon {
        margin-top: 2px;
        color: var(--pri);
      }
    `,
  ],
})
export class LandingPricing {
  protected readonly plans = [
    {
      pro: false,
      name: 'Miễn phí',
      price: '0đ',
      per: 'Dùng lâu dài',
      action: 'Đăng ký gói Miễn phí',
      features: [
        'Tối đa 2 lớp',
        'Điểm danh và xin nghỉ',
        'Theo dõi học phí',
        'Thông báo cho phụ huynh',
      ],
    },
    {
      pro: true,
      name: 'Pro',
      price: '500.000đ',
      per: 'Mỗi tháng, giá dự kiến',
      action: 'Đăng ký dùng thử 14 ngày',
      features: [
        'Không giới hạn số lớp',
        'Nhắc học phí một chạm, tự đối soát',
        'Hồ sơ dạy thêm: trang công khai, bảng niêm yết',
        'Cảnh báo học sinh sắp nghỉ',
        'Lương giáo viên, thu chi, đề thi',
        'Theme cao cấp',
      ],
    },
  ];
}
