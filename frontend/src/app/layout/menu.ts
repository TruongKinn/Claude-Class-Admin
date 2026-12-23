import { Role } from '../core/models';
import { IconName } from '../shared/icon';

export interface NavItem {
  url: string;
  label: string;
  icon: IconName;
  /** Chỉ sáng khi đúng địa chỉ này (trang gốc của vai). */
  exact?: boolean;
}
export interface NavGroup {
  /** Bỏ trống thì các mục hiện thẳng, không gom nhóm. */
  label?: string;
  icon?: IconName;
  items: NavItem[];
}

const item = (url: string, label: string, icon: IconName, exact = false): NavItem => ({
  url,
  label,
  icon,
  exact,
});

/** Menu cột trái trên máy tính. */
export const SIDEBAR: Record<Role, NavGroup[]> = {
  owner: [
    { items: [item('/owner', 'Tổng quan', 'home', true)] },
    {
      label: 'Lớp và học phí',
      icon: 'classes',
      items: [
        item('/owner/classes', 'Lớp học', 'classes'),
        item('/owner/fees', 'Học phí', 'fees'),
        item('/owner/collect', 'Thu học phí', 'collect'),
        item('/owner/risk', 'Sắp nghỉ học', 'risk'),
      ],
    },
    {
      label: 'Hồ sơ dạy thêm',
      icon: 'legal',
      items: [
        item('/owner/legal', 'Tình trạng hồ sơ', 'status', true),
        item('/owner/legal/doc', 'Bản công khai', 'globe'),
      ],
    },
    {
      label: 'Vận hành',
      icon: 'leaves',
      items: [
        item('/owner/leads', 'Tuyển sinh', 'leads'),
        item('/owner/slots', 'Thời khóa biểu', 'leaves'),
        item('/owner/rooms', 'Phòng học', 'rooms'),
        item('/owner/staff', 'Giáo viên', 'staff'),
        item('/owner/accounts', 'Tài khoản', 'tenants'),
      ],
    },
    {
      label: 'Tài chính',
      icon: 'fees',
      items: [
        item('/owner/report', 'Doanh thu', 'report'),
        item('/owner/bills', 'Hóa đơn', 'bills'),
        item('/owner/pay', 'Lương', 'pay'),
        item('/owner/cash', 'Thu chi', 'cash'),
        item('/owner/plan', 'Gói Pro', 'plan'),
      ],
    },
    {
      label: 'Học tập',
      icon: 'scores',
      items: [
        item('/owner/bank', 'Ngân hàng câu hỏi', 'bank'),
        item('/owner/exams', 'Đề thi', 'exams'),
        item('/owner/marks', 'Sổ điểm', 'marks'),
        item('/owner/docs', 'Tài liệu', 'docs'),
      ],
    },
  ],
  teacher: [
    {
      items: [
        item('/teacher', 'Lịch dạy', 'home', true),
        item('/teacher/hw', 'Bài tập', 'hw'),
        item('/teacher/leaves', 'Đơn nghỉ', 'leaves'),
        item('/teacher/report03', 'Báo cáo hiệu trưởng', 'report03'),
      ],
    },
  ],
  parent: [
    {
      items: [
        item('/parent', 'Con tôi', 'home', true),
        item('/parent/fee', 'Học phí', 'fee'),
        item('/parent/leave', 'Xin nghỉ', 'leaves'),
        item('/parent/notices', 'Thông báo', 'notices'),
      ],
    },
  ],
  student: [
    {
      items: [
        item('/student', 'Lịch học', 'home', true),
        item('/student/hw', 'Bài tập', 'hw'),
        item('/student/scores', 'Điểm', 'scores'),
        item('/student/study', 'Học liệu', 'study'),
      ],
    },
  ],
  admin: [
    {
      items: [
        item('/admin', 'Tổng quan', 'home', true),
        item('/admin/tenants', 'Trung tâm', 'tenants'),
        item('/admin/subs', 'Thu phí', 'subs'),
        item('/admin/jobs', 'Công việc', 'more'),
      ],
    },
  ],
};

/** Thanh dưới trên điện thoại. */
export const TABS: Record<Role, NavItem[]> = {
  owner: [
    item('/owner', 'Tổng quan', 'home', true),
    item('/owner/classes', 'Lớp', 'classes'),
    item('/owner/fees', 'Học phí', 'fees'),
    item('/owner/legal', 'Hồ sơ', 'legal'),
    item('/owner/more', 'Phân hệ', 'more'),
  ],
  teacher: SIDEBAR.teacher[0].items.map((i) =>
    i.url === '/teacher/report03' ? { ...i, label: 'Báo cáo' } : i,
  ),
  parent: SIDEBAR.parent[0].items,
  student: SIDEBAR.student[0].items,
  admin: SIDEBAR.admin[0].items,
};
