import { Component, signal } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';
import { Icon } from '../shared/icon';
import { SECTION } from './landing-styles';

/** Câu hỏi thường gặp, mỗi lúc mở một câu. */
@Component({
  selector: 'app-landing-faq',
  imports: [Icon, TPipe],
  template: `
    <div class="wrap">
      <h2 class="title">{{ 'Câu hỏi thường gặp' | t }}</h2>
      <div>
        @for (item of items; track item.q) {
          <div class="item">
            <button type="button" [attr.aria-expanded]="open() === $index" (click)="flip($index)">
              <span>{{ item.q | t }}</span>
              <app-icon name="down" />
            </button>
            @if (open() === $index) {
              <p>{{ item.a | t }}</p>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    SECTION,
    `
      .wrap {
        max-width: 860px;
        gap: 20px;
        padding-top: 0;
      }
      .item {
        border-bottom: 1px solid var(--line);
      }
      button {
        width: 100%;
        min-height: 64px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        padding: 8px 0;
        border: 0;
        background: transparent;
        color: var(--text);
        font-size: 17px;
        font-weight: 700;
        text-align: left;
      }
      button[aria-expanded='true'] app-icon {
        transform: rotate(180deg);
      }
      p {
        margin-bottom: 20px;
        font-size: 15px;
        line-height: 1.65;
        color: var(--muted);
      }
    `,
  ],
})
export class LandingFaq {
  protected readonly items = [
    {
      q: 'Phụ huynh có phải cài ứng dụng không?',
      a: 'Bản đầu chạy trên trình duyệt điện thoại và ứng dụng Android. Thông báo qua Zalo đang được lên kế hoạch.',
    },
    {
      q: 'Ứng dụng có giữ tiền học phí không?',
      a: 'Không. Phụ huynh chuyển thẳng vào tài khoản của bạn, ứng dụng chỉ ghi sổ.',
    },
    {
      q: 'Tôi chỉ có một lớp nhỏ, có cần trả phí không?',
      a: 'Không. Gói Miễn phí dùng cho tối đa 2 lớp.',
    },
    {
      q: 'Hồ sơ dạy thêm có thay được việc đăng ký không?',
      a: 'Không. Bạn vẫn phải tự đăng ký kinh doanh và nộp hồ sơ theo quy định của địa phương. Ứng dụng giúp chuẩn bị và theo dõi.',
    },
  ];
  protected readonly open = signal(0);

  protected flip(index: number): void {
    this.open.update((current) => (current === index ? -1 : index));
  }
}
