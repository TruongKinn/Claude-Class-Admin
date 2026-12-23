import { Injectable, computed, inject, signal } from '@angular/core';
import { Api } from './api';
import { ClassRoom, Student, Weekday } from './models';
import { Remote } from './remote';
import { Session } from './session';

export interface FeeSummary {
  month: string;
  collected: number;
  outstanding: number;
  unpaidStudents: number;
  pendingStudents: number;
  history: { month: string; collected: number }[];
}
export interface Risk {
  studentId: string;
  /** null khi chưa có gói Pro. */
  name: string | null;
  classId: string;
  missed: number;
  presentLast: boolean | null;
  unpaid: boolean;
  level: 'HIGH' | 'MEDIUM';
}
export interface Revenue {
  classId: string;
  className: string;
  collected: number;
  expected: number;
}
export interface Attendance {
  date: string;
  saved: boolean;
  records: { studentId: string; present: boolean }[];
}
export interface NewClass {
  name: string;
  days: Weekday[];
  time: string;
  teacherId?: string;
}

/** Lớp, học sinh, học phí. Số tiền đều do máy chủ tính. */
@Injectable({ providedIn: 'root' })
export class SchoolStore {
  private readonly api = inject(Api);

  readonly classes = new Remote<ClassRoom[]>([], () => this.api.get('/classes'));
  readonly students = new Remote<Student[]>([], () => this.api.get('/students'));
  readonly summary = new Remote<FeeSummary | null>(null, () => this.api.get('/fees/summary'));
  readonly risk = new Remote<Risk[]>([], () => this.api.get('/fees/risk'));
  readonly revenue = new Remote<Revenue[]>([], () => this.api.get('/reports/revenue'));

  /** Phụ huynh nhiều con thì chọn con đang xem; học sinh chỉ thấy chính mình. */
  readonly childId = signal('');
  readonly child = computed(() => {
    const list = this.students.value();
    return list.find((s) => s.id === this.childId()) ?? list[0];
  });

  constructor() {
    inject(Session).onReset(() => {
      for (const part of [this.classes, this.students, this.summary, this.risk, this.revenue]) {
        part.reset();
      }
      this.childId.set('');
    });
  }

  classById(id: string): ClassRoom | undefined {
    return this.classes.value().find((c) => c.id === id);
  }

  studentById(id: string): Student | undefined {
    return this.students.value().find((s) => s.id === id);
  }

  studentsOf(classId: string): Student[] {
    return this.students.value().filter((s) => s.classId === classId);
  }

  async addClass(data: NewClass): Promise<ClassRoom> {
    const created = await this.api.post<ClassRoom>('/classes', data);
    await this.classes.reload();
    return created;
  }

  async addStudent(classId: string, name: string): Promise<void> {
    await this.api.post('/students', { classId, name });
    await this.refreshStudents();
  }

  async removeStudent(id: string): Promise<void> {
    await this.api.delete(`/students/${id}`);
    await this.refreshStudents();
  }

  async toggleDiscount(id: string): Promise<void> {
    await this.api.post(`/students/${id}/discount`);
    await this.refreshStudents();
  }

  async setNote(id: string, note: string): Promise<void> {
    await this.api.put(`/students/${id}/note`, { note });
    await this.students.refresh();
  }

  /** Thu số buổi phụ huynh đã báo, hoặc toàn bộ còn nợ. */
  async collect(studentId: string): Promise<{ amount: number; sessions: number }> {
    return this.fee<{ amount: number; sessions: number }>(`/fees/${studentId}/collect`);
  }

  async undo(studentId: string): Promise<void> {
    await this.fee(`/fees/${studentId}/undo`);
  }

  async report(studentId: string): Promise<void> {
    await this.fee(`/fees/${studentId}/report`);
  }

  async remind(studentId: string): Promise<void> {
    await this.api.post(`/fees/${studentId}/remind`);
  }

  remindAll(): Promise<{ count: number }> {
    return this.api.post('/fees/remind-all');
  }

  attendance(classId: string, date: string): Promise<Attendance> {
    return this.api.get(`/classes/${classId}/attendance?date=${date}`);
  }

  async saveAttendance(classId: string, date: string, absentStudentIds: string[]): Promise<void> {
    await this.api.put(`/classes/${classId}/attendance`, { date, absentStudentIds });
    await this.students.refresh();
  }

  async refreshStudents(): Promise<void> {
    await Promise.all(
      [this.students, this.classes, this.summary, this.risk, this.revenue].map((p) => p.refresh()),
    );
  }

  /** Thao tác tiền: lỗi hay không cũng nạp lại để thấy trạng thái thật. */
  private async fee<T = void>(path: string): Promise<T> {
    try {
      return await this.api.post<T>(path);
    } finally {
      await this.refreshStudents();
    }
  }
}
