import { TenantStore } from '../core/tenant.store';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import { PageHeader } from '../shared/page-header';
import { OWNER_TABLE } from './owner-table';

const link = (url: string, title: string, sub: string, pro = false) => ({ url, title, sub, pro });
const LINKS = [
  link('/owner/report', 'Báo cáo doanh thu', 'Đã thu theo từng lớp'),
  link('/owner/leads', 'Tuyển sinh', 'Khách quan tâm, học thử, ghi danh', true),
  link('/owner/slots', 'Thời khóa biểu', 'Xếp lịch, báo nghỉ, học bù'),
  link('/owner/rooms', 'Phòng học', 'Danh sách và sức chứa'),
  link('/owner/bills', 'Hóa đơn và giảm giá', 'Phát hành, ưu đãi'),
  link('/owner/pay', 'Lương giáo viên', 'Tính theo buổi dạy', true),
  link('/owner/cash', 'Thu chi', 'Chi phí và lợi nhuận', true),
  link('/owner/bank', 'Ngân hàng câu hỏi', 'Soạn câu hỏi theo mức độ', true),
  link('/owner/exams', 'Đề thi', 'Tạo và mở đề', true),
  link('/owner/marks', 'Sổ điểm', 'Nhập điểm kiểm tra'),
  link('/owner/docs', 'Tài liệu', 'Chia sẻ cho học sinh'),
  link('/owner/staff', 'Nhân sự', 'Giáo viên và phân công'),
  link('/owner/accounts', 'Tài khoản', 'Cấp tài khoản giáo viên, phụ huynh, học sinh'),
];

@Component({
  selector: 'app-more',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    <app-page-header heading="Phân hệ" sub="Tất cả chức năng quản lý" />
    <section class="card list table">
      @for (l of links; track l.url) {
        <div class="row">
          <h2 class="name">{{ l.title | t }}</h2>
          <p class="sub">{{ l.sub | t }}</p>
          @if (l.pro && !tenant.pro()) {
            <span class="mark"><span class="tag pro">Pro</span></span>
          }
          <div class="actions">
            <a
              class="btn primary"
              [routerLink]="l.url"
              [attr.aria-label]="('Mở' | t) + ' ' + (l.title | t)"
              >{{ 'Mở' | t }}</a
            >
          </div>
        </div>
      }
    </section>
  `,
  styles: OWNER_TABLE,
})
export class More {
  protected readonly tenant = inject(TenantStore);
  protected readonly links = LINKS;
}
