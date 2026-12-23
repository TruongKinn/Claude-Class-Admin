export const ROLES = ['owner', 'teacher', 'parent', 'student', 'admin'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_NAME: Record<Role, string> = {
  owner: 'Chủ lớp',
  teacher: 'Giáo viên',
  parent: 'Phụ huynh',
  student: 'Học sinh',
  admin: 'Quản trị nền tảng',
};
export type PaymentStatus = 'none' | 'paid' | 'pending' | 'unpaid';

export const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export interface ClassRoom {
  id: string;
  name: string;
  days: Weekday[];
  /** Giờ bắt đầu, dạng HH:mm. */
  time: string;
  teacherId: string | null;
  teacherName: string | null;
  studentCount: number;
}

export interface Student {
  id: string;
  name: string;
  classId: string;
  note: string | null;
  discount: boolean;
  /** Buổi điểm danh gần nhất; null khi chưa điểm danh. */
  present: boolean | null;
  sessions: number;
  missed: number;
  paidSessions: number;
  reportedSessions: number;
  /** Ba số tiền do máy chủ tính; giáo viên nhận 0. */
  fee: number;
  paid: number;
  due: number;
  status: Uppercase<PaymentStatus>;
}

export const paymentStatus = (s: Student): PaymentStatus =>
  s.status.toLowerCase() as PaymentStatus;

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

export const formatSchedule = (c: { days: readonly string[]; time: string }): string =>
  `${c.days.join(', ')}, ${c.time}`;

const VIETNAM = 'Asia/Ho_Chi_Minh';

/** Hôm nay theo giờ Việt Nam, dạng yyyy-MM-dd. */
export const today = (date = new Date()): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: VIETNAM }).format(date);

/** Tháng này, 1 đến 12. */
export const currentMonth = (): number => Number(today().slice(5, 7));

/** yyyy-MM-dd (hoặc thời điểm ISO) thành dd/MM. */
export const formatDate = (value: string): string =>
  `${value.slice(8, 10)}/${value.slice(5, 7)}`;
