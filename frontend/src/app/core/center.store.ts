import { Injectable, inject } from '@angular/core';
import { Api } from './api';
import { PaymentStatus } from './models';
import { Remote } from './remote';
import { SchoolStore } from './school.store';
import { Session } from './session';
import { TenantStore } from './tenant.store';

export interface Staff {
  id: string;
  name: string;
  job: string;
  level: string | null;
  major: string | null;
  unit: string | null;
  userId: string | null;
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
  className: string;
  day: string;
  time: string;
  room: string;
  status: 'NORMAL' | 'OFF' | 'MAKEUP';
}
export interface Room {
  id: string;
  name: string;
  capacity: number;
}
export interface Bill {
  studentId: string;
  name: string;
  code: string;
  amount: number;
  discount: boolean;
  status: Uppercase<PaymentStatus>;
}
export interface Payroll {
  id: string;
  staffId: string;
  name: string;
  sessions: number;
  amount: number;
  paid: boolean;
}
export interface Cashflow {
  income: number;
  expense: number;
  balance: number;
  expenses: { id: string; name: string; amount: number }[];
}
export interface Legal {
  registered: boolean;
  address: string | null;
  phone: string | null;
  place: string | null;
  mode: string | null;
  minutes: number;
  /** Chuỗi nội dung tại lần đăng trang công khai gần nhất. */
  published: string | null;
  report03Sent: boolean;
}
export interface Report03 {
  sent: boolean;
  place: string | null;
  mode: string | null;
  classes: { name: string; days: string[]; time: string }[];
}
export interface TenantRow {
  id: string;
  name: string;
  plan: 'FREE' | 'PRO';
  pro: boolean;
  active: boolean;
  paid: boolean;
  createdAt: string;
}
export interface AdminSummary {
  tenants: number;
  active: number;
  monthlyRevenue: number;
}
export interface Account {
  id: string;
  username: string;
  fullName: string;
  role: 'OWNER' | 'TEACHER' | 'PARENT' | 'STUDENT';
  active: boolean;
}
export interface NewAccount {
  username: string;
  password: string;
  fullName: string;
  role: 'TEACHER' | 'PARENT' | 'STUDENT';
  staffId?: string;
  studentIds?: string[];
}
export interface NewTenant {
  name: string;
  ownerName: string;
  ownerUsername: string;
  ownerPassword: string;
}

/** Giá Pro mỗi tháng theo hợp đồng API; số tiền thật do máy chủ tính trên đơn. */
export const PRO_PRICE = 500_000;
export const PAY_PER_SESSION = 200_000;

/** Vận hành trung tâm và nền tảng. */
@Injectable({ providedIn: 'root' })
export class CenterStore {
  private readonly api = inject(Api);
  private readonly school = inject(SchoolStore);
  private readonly tenant = inject(TenantStore);

  readonly staff = new Remote<Staff[]>([], () => this.api.get('/staff'));
  readonly leads = new Remote<Lead[]>([], () => this.api.get('/leads'));
  readonly slots = new Remote<Slot[]>([], () => this.api.get('/slots'));
  readonly rooms = new Remote<Room[]>([], () => this.api.get('/rooms'));
  readonly bills = new Remote<Bill[]>([], () => this.api.get('/bills'));
  readonly payroll = new Remote<Payroll[]>([], () => this.api.get('/payroll'));
  readonly cashflow = new Remote<Cashflow | null>(null, () => this.api.get('/cashflow'));
  readonly legal = new Remote<Legal | null>(null, () => this.api.get('/legal'));
  readonly report03 = new Remote<Report03 | null>(null, () => this.api.get('/legal/report03'));
  readonly tenants = new Remote<TenantRow[]>([], () => this.api.get('/admin/tenants'));
  readonly adminSummary = new Remote<AdminSummary | null>(null, () =>
    this.api.get('/admin/summary'),
  );
  readonly accounts = new Remote<Account[]>([], () => this.api.get('/users'));

  constructor() {
    inject(Session).onReset(() => {
      for (const part of [
        this.staff,
        this.leads,
        this.slots,
        this.rooms,
        this.bills,
        this.payroll,
        this.cashflow,
        this.legal,
        this.report03,
        this.tenants,
        this.adminSummary,
        this.accounts,
      ]) {
        part.reset();
      }
    });
  }

  async addStaff(name: string, job: string): Promise<void> {
    await this.api.post('/staff', { name, job });
    await this.staff.refresh();
  }

  async updateStaff(staff: Staff, change: Partial<Staff>): Promise<void> {
    const { name, job, level, major, unit } = { ...staff, ...change };
    await this.api.put(`/staff/${staff.id}`, { name, job, level, major, unit });
    await this.staff.refresh();
  }

  async removeStaff(id: string): Promise<void> {
    await this.api.delete(`/staff/${id}`);
    await Promise.all([this.staff.refresh(), this.school.classes.refresh()]);
  }

  async addLead(name: string, need: string): Promise<void> {
    await this.api.post('/leads', { name, need });
    await this.leads.refresh();
  }

  /** Bước cuối (ghi danh) cần lớp nhận học sinh. */
  async advanceLead(lead: Lead, classId?: string): Promise<void> {
    await this.api.post(`/leads/${lead.id}/advance`, lead.step === 2 ? { classId } : {});
    await Promise.all([this.leads.refresh(), this.school.refreshStudents()]);
  }

  async addSlot(slot: Pick<Slot, 'classId' | 'day' | 'time' | 'room'>): Promise<void> {
    await this.api.post('/slots', slot);
    await this.slots.refresh();
  }

  async cancelSlot(id: string): Promise<void> {
    await this.api.post(`/slots/${id}/off`);
    await this.slots.refresh();
  }

  async makeUpSlot(id: string): Promise<void> {
    await this.api.post(`/slots/${id}/makeup`);
    await this.slots.refresh();
  }

  async addRoom(name: string, capacity: number): Promise<void> {
    await this.api.post('/rooms', { name, capacity });
    await this.rooms.refresh();
  }

  async sendBills(): Promise<{ count: number }> {
    return this.api.post('/bills/send');
  }

  async payPayroll(id: string): Promise<void> {
    await this.api.post(`/payroll/${id}/pay`);
    await Promise.all([this.payroll.refresh(), this.cashflow.refresh()]);
  }

  async addExpense(name: string, amount: number): Promise<void> {
    await this.api.post('/expenses', { name, amount });
    await this.cashflow.refresh();
  }

  async saveLegal(
    legal: Pick<Legal, 'address' | 'phone' | 'place' | 'mode' | 'minutes'>,
    price: number,
  ): Promise<void> {
    await this.api.put('/legal', legal);
    if (price !== this.tenant.price()) await this.tenant.update({ pricePerSession: price });
    await this.legal.refresh();
  }

  async registerBusiness(): Promise<void> {
    await this.api.post('/legal/register');
    await this.legal.refresh();
  }

  async publish(signature: string): Promise<void> {
    await this.api.post('/legal/publish', { signature });
    await this.legal.refresh();
  }

  async sendReport03(relation: string): Promise<void> {
    await this.api.post('/legal/report03', { relation });
    await this.report03.refresh();
  }

  async addTenant(data: NewTenant): Promise<void> {
    await this.api.post('/admin/tenants', data);
    await this.refreshTenants();
  }

  async updateTenant(
    id: string,
    change: { plan?: 'FREE' | 'PRO'; active?: boolean },
  ): Promise<void> {
    await this.api.patch(`/admin/tenants/${id}`, change);
    await this.refreshTenants();
  }

  async addAccount(account: NewAccount): Promise<void> {
    await this.api.post('/users', account);
    await this.accounts.refresh();
  }

  async updateAccount(id: string, change: { active?: boolean; password?: string }): Promise<void> {
    await this.api.patch(`/users/${id}`, change);
    await this.accounts.refresh();
  }

  private async refreshTenants(): Promise<void> {
    await Promise.all([this.tenants.refresh(), this.adminSummary.refresh()]);
  }
}
