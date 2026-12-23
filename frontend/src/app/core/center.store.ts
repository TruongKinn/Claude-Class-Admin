import { Injectable, computed, inject, signal } from '@angular/core';
import { SchoolStore } from './school.store';

export interface Staff {
  id: string;
  name: string;
  job: string;
  level: string;
  major: string;
  unit: string;
}
export interface Lead {
  id: string;
  name: string;
  need: string;
  /** 0 mới, 1 hẹn học thử, 2 đã học thử, 3 đã ghi danh. */
  step: 0 | 1 | 2 | 3;
}
export interface Slot {
  id: string;
  classId: string;
  day: string;
  time: string;
  room: string;
  status: '' | 'Nghỉ' | 'Học bù';
}
export interface Room {
  id: string;
  name: string;
  capacity: number;
}
export interface Payroll {
  id: string;
  name: string;
  sessions: number;
  paid: boolean;
}
export interface Expense {
  id: string;
  name: string;
  amount: number;
}
export interface Legal {
  registered: boolean;
  address: string;
  phone: string;
  place: string;
  mode: string;
  minutes: number;
}
export interface Tenant {
  id: string;
  name: string;
  /** Chỉ số trong PLANS. */
  plan: 0 | 1;
  active: boolean;
  paid: boolean;
}

export const PLANS = [
  { name: 'Miễn phí', price: 0 },
  { name: 'Pro', price: 500_000 },
] as const;
export const PAY_PER_SESSION = 200_000;
export const FREE_CLASS_LIMIT = 2;

/** Vận hành trung tâm và nền tảng. Dữ liệu mẫu trong bộ nhớ. */
@Injectable({ providedIn: 'root' })
export class CenterStore {
  private readonly school = inject(SchoolStore);
  private lastId = 0;
  private readonly _staff = signal<Staff[]>([
    {
      id: 's1',
      name: 'Giáo viên 1',
      job: 'Dạy Toán 9',
      level: 'Cử nhân',
      major: 'Sư phạm Toán',
      unit: 'Trường THCS (ví dụ)',
    },
    { id: 's2', name: 'Giáo viên 2', job: 'Dạy Toán 8', level: '', major: '', unit: '' },
  ]);
  private readonly _leads = signal<Lead[]>([
    { id: 'l1', name: 'Khách 1', need: 'Toán 9', step: 0 },
    { id: 'l2', name: 'Khách 2', need: 'Toán 8', step: 1 },
  ]);
  private readonly _slots = signal<Slot[]>([
    { id: 'sl1', classId: 'A', day: 'T4', time: '18:00', room: 'Phòng 2', status: '' },
    { id: 'sl2', classId: 'B', day: 'T4', time: '19:45', room: 'Phòng 1', status: '' },
  ]);
  private readonly _rooms = signal<Room[]>([
    { id: 'r1', name: 'Phòng 1', capacity: 12 },
    { id: 'r2', name: 'Phòng 2', capacity: 15 },
  ]);
  private readonly _payroll = signal<Payroll[]>([
    { id: 'p1', name: 'Giáo viên 1', sessions: 12, paid: false },
    { id: 'p2', name: 'Giáo viên 2', sessions: 8, paid: false },
  ]);
  private readonly _expenses = signal<Expense[]>([
    { id: 'x1', name: 'Thuê mặt bằng', amount: 5_000_000 },
    { id: 'x2', name: 'Điện nước', amount: 800_000 },
  ]);
  private readonly _legal = signal<Legal>({
    registered: false,
    address: '',
    phone: '',
    place: '',
    mode: 'Trực tiếp tại lớp',
    minutes: 90,
  });
  private readonly _tenants = signal<Tenant[]>([
    { id: 'n1', name: 'Trung tâm 1', plan: 0, active: true, paid: true },
    { id: 'n2', name: 'Trung tâm 2', plan: 0, active: true, paid: false },
  ]);

  readonly staff = this._staff.asReadonly();
  readonly leads = this._leads.asReadonly();
  readonly slots = this._slots.asReadonly();
  readonly rooms = this._rooms.asReadonly();
  readonly payroll = this._payroll.asReadonly();
  readonly expenses = this._expenses.asReadonly();
  readonly legal = this._legal.asReadonly();
  readonly tenants = this._tenants.asReadonly();
  /** Nội dung hồ sơ tại lần đăng trang công khai gần nhất, rỗng nếu chưa đăng. */
  readonly published = signal('');
  /** Giáo viên đã gửi báo cáo hiệu trưởng (Mẫu số 03). */
  readonly report03 = signal(false);
  /** Trung tâm đầu tiên là trung tâm của vai chủ lớp. */
  readonly pro = computed(() => this._tenants()[0]?.plan === 1);

  addStaff(name: string, job: string): void {
    this._staff.update((l) => [
      ...l,
      { id: this.newId(), name, job, level: '', major: '', unit: '' },
    ]);
    this.school.addTeacher(name);
  }

  updateStaff(id: string, change: Partial<Staff>): void {
    this._staff.update((l) => l.map((x) => (x.id === id ? { ...x, ...change } : x)));
  }

  removeStaff(id: string): void {
    const person = this._staff().find((x) => x.id === id);
    this._staff.update((l) => l.filter((x) => x.id !== id));
    if (person) this.school.removeTeacher(person.name);
  }

  addLead(name: string, need: string): void {
    this._leads.update((l) => [...l, { id: this.newId(), name, need, step: 0 }]);
  }

  /** Chuyển sang bước kế; bước cuối ghi danh vào lớp. */
  advanceLead(id: string, classId = 'A'): void {
    const lead = this._leads().find((x) => x.id === id);
    if (!lead || lead.step >= 3) return;
    if (lead.step === 2) this.school.addStudent(classId, lead.name);
    const step = (lead.step + 1) as Lead['step'];
    this._leads.update((l) => l.map((x) => (x.id === id ? { ...x, step } : x)));
  }

  /** Trả về false khi trùng phòng cùng thứ cùng giờ. */
  addSlot(classId: string, day: string, time: string, room: string): boolean {
    if (this._slots().some((x) => x.day === day && x.time === time && x.room === room))
      return false;
    this._slots.update((l) => [...l, { id: this.newId(), classId, day, time, room, status: '' }]);
    return true;
  }

  updateSlot(id: string, change: Partial<Slot>): void {
    this._slots.update((l) => l.map((x) => (x.id === id ? { ...x, ...change } : x)));
  }

  addRoom(name: string, capacity: number): void {
    this._rooms.update((l) => [...l, { id: this.newId(), name, capacity }]);
  }

  markPaid(id: string): void {
    this._payroll.update((l) => l.map((x) => (x.id === id ? { ...x, paid: true } : x)));
  }

  addExpense(name: string, amount: number): void {
    this._expenses.update((l) => [...l, { id: this.newId(), name, amount }]);
  }

  updateLegal(change: Partial<Legal>): void {
    this._legal.update((value) => ({ ...value, ...change }));
  }

  addTenant(name: string): void {
    this._tenants.update((l) => [
      ...l,
      { id: this.newId(), name, plan: 0, active: true, paid: false },
    ]);
  }

  updateTenant(id: string, change: Partial<Tenant>): void {
    this._tenants.update((l) => l.map((x) => (x.id === id ? { ...x, ...change } : x)));
  }

  /** Bật gói Pro cho trung tâm của vai chủ lớp (giả lập). */
  upgrade(paid: boolean): void {
    this.updateTenant(this._tenants()[0].id, paid ? { plan: 1, paid: true } : { plan: 1 });
  }

  private newId(): string {
    return `c-${++this.lastId}`;
  }
}
