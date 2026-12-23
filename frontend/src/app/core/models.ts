export const ROLES = ['owner', 'teacher', 'parent', 'student', 'admin'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_NAME: Record<Role, string> = {
  owner: 'Chủ lớp',
  teacher: 'Giáo viên',
  parent: 'Phụ huynh',
  student: 'Học sinh',
  admin: 'Quản trị nền tảng',
};
/** Học sinh mẫu mà vai phụ huynh và học sinh đang xem. */
export const DEMO_STUDENT_ID = '2';
export type PaymentStatus = 'none' | 'paid' | 'pending' | 'unpaid';

export const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface ClassRoom {
  id: string;
  name: string;
  days: Weekday[];
  /** Giờ bắt đầu, dạng HH:mm. */
  time: string;
  teacher: string;
}

export interface Student {
  id: string;
  name: string;
  classId: string;
  /** Có mặt ở buổi điểm danh gần nhất. */
  present: boolean;
  /** Số buổi lớp đã học trong tháng. Buổi vắng vẫn tính học phí. */
  sessions: number;
  /** Các lần đã thu, mỗi phần tử là số buổi của lần đó. */
  receipts: number[];
  /** Số buổi phụ huynh báo đã chuyển tiền, chờ chủ lớp xác nhận. */
  reported: number;
  /** Ngày điểm danh gần nhất (yyyy-MM-dd), để lưu lại trong ngày không cộng thêm buổi. */
  lastAttendance?: string;
  note: string;
  /** Số buổi vắng trong tháng. */
  missed?: number;
  /** Được giảm 10% học phí tháng này. */
  discount?: boolean;
}

export const unpaidSessions = (s: Student): number =>
  s.sessions - s.receipts.reduce((total, n) => total + n, 0);

export function paymentStatus(s: Student): PaymentStatus {
  if (s.sessions === 0) return 'none';
  if (unpaidSessions(s) === 0) return 'paid';
  return s.reported > 0 ? 'pending' : 'unpaid';
}

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  none: 'Chưa có buổi',
  paid: 'Đã đóng',
  pending: 'Chờ xác nhận',
  unpaid: 'Chưa đóng',
};

export const PAYMENT_TONE: Record<PaymentStatus, 'good' | 'bad' | ''> = {
  none: '',
  paid: 'good',
  pending: '',
  unpaid: 'bad',
};

export const formatMoney = (value: number): string => value.toLocaleString('vi-VN') + 'đ';

export const formatSchedule = (c: ClassRoom): string => `${c.days.join(', ')}, ${c.time}`;
