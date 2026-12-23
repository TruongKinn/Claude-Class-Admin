import { Component, signal } from '@angular/core';
import { TPipe } from '../core/i18n/i18n';
import { Icon } from '../shared/icon';
import { SECTION } from './landing-styles';

const ROLES = [
  {
    name: 'Chủ lớp',
    tasks: [
      ['Xem ai chưa đóng', 'Tổng còn phải thu và danh sách theo lớp.'],
      ['Xếp lịch và phòng', 'Báo trùng phòng, báo nghỉ, xếp học bù.'],
      ['Quản lý tuyển sinh', 'Từ lúc hỏi đến học thử và ghi danh.'],
      ['Báo cáo và thu chi', 'Doanh thu theo lớp, lương giáo viên.'],
    ],
  },
  {
    name: 'Giáo viên',
    tasks: [
      ['Điểm danh trong một màn', 'Lưu xong phụ huynh được báo.'],
      ['Giao và chấm bài', 'Biết ai chưa nộp.'],
      ['Duyệt đơn nghỉ', 'Đơn từ phụ huynh về thẳng lớp.'],
      ['Ghi nhận xét', 'Gom thành sổ liên lạc cuối tháng.'],
    ],
  },
  {
    name: 'Phụ huynh',
    tasks: [
      ['Biết con có đi học', 'Số buổi có mặt và vắng.'],
      ['Đóng học phí rõ ràng', 'Số tiền, hạn và nội dung chuyển khoản.'],
      ['Xin nghỉ cho con', 'Gửi trong vài giây, thấy trạng thái duyệt.'],
      ['Đọc sổ liên lạc', 'Điểm và lời thầy cô theo tháng.'],
    ],
  },
  {
    name: 'Học sinh',
    tasks: [
      ['Xem lịch học', 'Buổi tiếp theo ở ngay trang đầu.'],
      ['Nộp bài', 'Thấy hạn nộp và bài còn thiếu.'],
      ['Xem điểm', 'Điểm bài tập và kiểm tra.'],
      ['Mở học liệu', 'Tài liệu và đề được chia sẻ.'],
    ],
  },
];

/** Việc của từng vai. */
@Component({
  selector: 'app-landing-roles',
  imports: [Icon, TPipe],
  template: `
    <div class="wrap">
      <div class="intro">
        <h2 class="title">{{ 'Mỗi người mở ra đúng việc của mình' | t }}</h2>
        <p class="lead">
          {{
            'Chủ lớp, giáo viên, phụ huynh và học sinh dùng chung dữ liệu nhưng mỗi người một màn hình.'
              | t
          }}
        </p>
      </div>
      <div class="tabs">
        @for (role of roles; track role.name) {
          <button type="button" [attr.aria-pressed]="chosen() === role" (click)="chosen.set(role)">
            {{ role.name | t }}
          </button>
        }
      </div>
      <div class="tasks">
        @for (task of chosen().tasks; track task[0]) {
          <div class="task">
            <app-icon name="check" [size]="18" />
            <div>
              <b>{{ task[0] | t }}</b>
              <p>{{ task[1] | t }}</p>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    SECTION,
    `
      .intro {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      button {
        min-height: 44px;
        padding: 0 20px;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--surface);
        color: var(--text);
        font-size: 14px;
        font-weight: 700;
      }
      button[aria-pressed='true'] {
        border-color: var(--pri);
        background: var(--pri);
        color: var(--on-pri);
      }
      .tasks {
        display: flex;
        flex-wrap: wrap;
        border-top: 3px double var(--line);
      }
      .task {
        flex: 1 1 320px;
        min-width: 0;
        display: flex;
        gap: 14px;
        padding: 22px 24px 22px 0;
        border-bottom: 1px solid var(--line);
      }
      app-icon {
        margin-top: 2px;
        color: var(--pri);
      }
      b {
        font-size: 17px;
      }
      p {
        font-size: 14px;
        line-height: 1.6;
        color: var(--muted);
      }
    `,
  ],
})
export class LandingRoles {
  protected readonly roles = ROLES;
  protected readonly chosen = signal(ROLES[0]);
}
