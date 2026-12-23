import { Component } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';
import { Icon } from '../shared/icon';
import { SECTION } from './landing-styles';

/** Phần hồ sơ dạy thêm và bảng công khai mẫu. */
@Component({
  selector: 'app-landing-records',
  imports: [Icon, TPipe],
  template: `
    <div class="wrap">
      <div class="copy">
        <h2 class="title">{{ 'Hồ sơ dạy thêm tự điền theo lớp bạn đang dạy' | t }}</h2>
        <p class="lead">
          {{
            'Môn học, lịch, học phí đã có sẵn trong sổ lớp. Ứng dụng đưa chúng vào bảng công khai, bạn không phải gõ lại.'
              | t
          }}
        </p>
        <ul>
          @for (point of points; track point.title) {
            <li>
              <app-icon name="check" [size]="18" />
              <div>
                <b>{{ point.title | t }}</b>
                <p>{{ point.text | t }}</p>
              </div>
            </li>
          }
        </ul>
        <p class="law">
          {{
            'Soạn theo Thông tư 29/2024/TT-BGDĐT, sửa đổi bởi Thông tư 19/2026. Hãy đối chiếu với văn bản chính thức trước khi niêm yết. Biểu mẫu giữ tiếng Việt.'
              | t
          }}
        </p>
      </div>
      <!-- Biểu mẫu niêm yết luôn là tiếng Việt, nền trắng. -->
      <div class="notice" lang="vi">
        <div class="heading">Công khai thông tin về tổ chức dạy thêm</div>
        <ol>
          @for (item of notice; track item.label) {
            <li>
              <span class="no">{{ $index + 1 }}.</span>
              <span
                ><b>{{ item.label }}</b
                >: {{ item.value }}</span
              >
            </li>
          }
        </ol>
        <div class="foot">
          <span>Bản xem trước, dữ liệu ví dụ</span>
          <svg
            role="img"
            aria-label="Mã QR mẫu"
            width="62"
            height="62"
            viewBox="0 0 21 21"
            shape-rendering="crispEdges"
            fill="currentColor"
          >
            <path
              fill-rule="evenodd"
              d="M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM14 0h7v7h-7zM15 1v5h5V1zM16 2h3v3h-3zM0 14h7v7H0zM1 15v5h5v-5zM2 16h3v3H2zM9 1h2v2H9zM12 4h1v3h-1zM8 8h3v2H8zM13 9h4v2h-4zM19 8h2v4h-2zM1 9h3v2H1zM6 11h3v2H6zM10 12h2v4h-2zM14 13h2v2h-2zM17 15h4v2h-4zM13 17h3v4h-3zM8 18h3v2H8zM18 19h3v2h-3z"
            />
          </svg>
        </div>
      </div>
    </div>
  `,
  styles: [
    SECTION,
    `
      :host {
        background: var(--soft);
      }
      .wrap {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 56px;
      }
      .copy {
        flex: 1 1 420px;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 22px;
      }
      ul,
      ol {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      ul {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      ul li {
        display: flex;
        gap: 12px;
        align-items: flex-start;
      }
      app-icon {
        margin-top: 2px;
        color: var(--pri);
      }
      ul b {
        font-size: 16px;
      }
      ul p {
        font-size: 14px;
        line-height: 1.6;
        color: var(--muted);
      }
      .law {
        font-size: 13px;
        line-height: 1.6;
        color: var(--muted);
      }
      .notice {
        flex: 1 1 340px;
        min-width: 0;
        max-width: 460px;
        padding: 28px 26px;
        border-radius: 6px;
        background: #fff;
        color: #17211e;
        transform: rotate(1.2deg);
        box-shadow: 0 30px 60px -24px rgb(0 20 15 / 45%);
      }
      .heading {
        padding-bottom: 12px;
        border-bottom: 2px solid #17211e;
        text-align: center;
        font-size: 15px;
        font-weight: 800;
        line-height: 1.5;
      }
      ol li {
        display: flex;
        gap: 10px;
        padding: 9px 0;
        border-bottom: 1px dotted #b9c4c0;
        font-size: 13px;
        line-height: 1.5;
      }
      .no {
        flex: none;
        font-weight: 700;
      }
      .foot {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 12px;
        padding-top: 16px;
        font-size: 12px;
        color: #4b5a56;
      }
      .foot svg {
        flex: none;
        color: #17211e;
      }
    `,
  ],
})
export class LandingRecords {
  protected readonly points = [
    {
      title: 'Biết ngay còn thiếu gì',
      text: 'Danh sách việc: đăng ký kinh doanh, thông tin người dạy, mức thu.',
    },
    {
      title: 'Đổi lịch hay học phí là được nhắc',
      text: 'Trang công khai cũ sẽ được đánh dấu để bạn đăng lại.',
    },
    { title: 'In bảng niêm yết kèm mã QR', text: 'Phụ huynh quét để xem bản mới nhất.' },
  ];
  protected readonly notice = [
    { label: 'Môn học và thời lượng', value: 'Toán 9, 3 buổi mỗi tuần, 90 phút mỗi buổi' },
    { label: 'Địa điểm tổ chức', value: 'Phòng 1, địa chỉ cơ sở' },
    { label: 'Hình thức tổ chức', value: 'Trực tiếp tại lớp' },
    { label: 'Thời khóa biểu', value: 'Thứ 2, 4, 6 lúc 18:00' },
    { label: 'Danh sách người dạy', value: 'Họ tên, trình độ, chuyên ngành, đơn vị' },
    { label: 'Mức thu tiền học thêm', value: '150.000đ mỗi buổi' },
  ];
}
