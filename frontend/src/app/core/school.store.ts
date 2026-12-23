import { Injectable, computed, signal } from '@angular/core';
import { ClassRoom, DEMO_STUDENT_ID, Student, unpaidSessions } from './models';

/** Dữ liệu mẫu trong bộ nhớ, tải lại trang là về ban đầu. Sẽ thay bằng API khi có backend. */
@Injectable({ providedIn: 'root' })
export class SchoolStore {
  private lastId = 0;
  private readonly _classes = signal<ClassRoom[]>([
    {
      id: 'A',
      name: 'Toán 9, Nhóm A',
      days: ['T2', 'T4', 'T6'],
      time: '18:00',
      teacher: 'Giáo viên 1',
    },
    { id: 'B', name: 'Toán 8, Nhóm B', days: ['T4', 'T7'], time: '19:45', teacher: 'Giáo viên 2' },
  ]);
  private readonly _students = signal<Student[]>([
    {
      id: '1',
      name: 'An',
      classId: 'A',
      present: true,
      sessions: 8,
      receipts: [8],
      reported: 0,
      note: '',
    },
    {
      id: '2',
      name: 'Bình',
      classId: 'A',
      present: true,
      sessions: 8,
      receipts: [],
      reported: 0,
      note: 'Cần luyện thêm hình học.',
    },
    {
      id: '3',
      name: 'Chi',
      classId: 'A',
      present: false,
      sessions: 6,
      missed: 2,
      receipts: [],
      reported: 0,
      note: '',
    },
    {
      id: '4',
      name: 'Dũng',
      classId: 'B',
      present: true,
      sessions: 8,
      receipts: [8],
      reported: 0,
      note: '',
    },
    {
      id: '5',
      name: 'Hà',
      classId: 'B',
      present: true,
      sessions: 7,
      missed: 1,
      receipts: [],
      reported: 7,
      note: '',
    },
  ]);

  readonly classes = this._classes.asReadonly();
  readonly students = this._students.asReadonly();
  private readonly _teachers = signal(['Giáo viên 1', 'Giáo viên 2']);
  private readonly _price = signal(150_000);
  readonly teachers = this._teachers.asReadonly();
  readonly pricePerSession = this._price.asReadonly();

  readonly collected = computed(() => this.sum((s) => this.feeOf(s) - this.dueOf(s)));
  /** Gồm cả khoản phụ huynh đã báo chuyển nhưng chủ lớp chưa xác nhận. */
  readonly outstanding = computed(() => this.sum((s) => this.dueOf(s)));

  classById(id: string): ClassRoom | undefined {
    return this._classes().find((c) => c.id === id);
  }

  studentById(id: string): Student | undefined {
    return this._students().find((s) => s.id === id);
  }

  studentsOf(classId: string): Student[] {
    return this._students().filter((s) => s.classId === classId);
  }

  /** Tổng học phí trong tháng. */
  feeOf(student: Student): number {
    return this.amountOf(student, student.sessions);
  }

  /** Tiền của một số buổi, đã tính giảm giá. */
  amountOf(student: Student, sessions: number): number {
    return Math.round(sessions * this.pricePerSession() * (student.discount ? 0.9 : 1));
  }

  /** Phần chưa thu. */
  dueOf(student: Student): number {
    return this.amountOf(student, unpaidSessions(student));
  }

  addClass(data: Omit<ClassRoom, 'id'>): string {
    const id = this.newId();
    this._classes.update((list) => [...list, { ...data, id }]);
    return id;
  }

  addStudent(classId: string, name: string): void {
    this._students.update((list) => [
      ...list,
      {
        id: this.newId(),
        name,
        classId,
        present: true,
        sessions: 0,
        receipts: [],
        reported: 0,
        note: '',
      },
    ]);
  }

  /** Học sinh mẫu của vai phụ huynh không xóa được; trả về false khi từ chối. */
  removeStudent(id: string): boolean {
    if (id === DEMO_STUDENT_ID) return false;
    this._students.update((list) => list.filter((s) => s.id !== id));
    return true;
  }

  setPrice(value: number): void {
    this._price.set(value);
  }

  addTeacher(name: string): void {
    this._teachers.update((list) => (list.includes(name) ? list : [...list, name]));
  }

  removeTeacher(name: string): void {
    this._teachers.update((list) => list.filter((t) => t !== name));
  }

  toggleDiscount(id: string): void {
    const student = this.studentById(id);
    if (student) this.patch(id, { discount: !student.discount });
  }

  /** Phụ huynh báo đã chuyển toàn bộ số buổi còn nợ. */
  reportPayment(id: string): void {
    const student = this.studentById(id);
    if (student) this.patch(id, { reported: unpaidSessions(student) });
  }

  /** Ghi nhận đã thu và trả về số tiền. Nếu phụ huynh đã báo chuyển thì chỉ thu đúng số buổi đã báo. */
  confirmPayment(id: string): number {
    const student = this.studentById(id);
    if (!student) return 0;
    const count = student.reported || unpaidSessions(student);
    if (count <= 0) return 0;
    this.patch(id, { receipts: [...student.receipts, count], reported: 0 });
    return this.amountOf(student, count);
  }

  /** Bỏ lần thu gần nhất. */
  undoPayment(id: string): void {
    const student = this.studentById(id);
    if (student) this.patch(id, { receipts: student.receipts.slice(0, -1) });
  }

  setNote(id: string, note: string): void {
    this.patch(id, { note });
  }

  /** Lần lưu đầu tiên trong ngày cộng một buổi cho cả lớp, kể cả học sinh vắng. */
  saveAttendance(classId: string, absentIds: ReadonlySet<string>, date = new Date()): void {
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((n) => String(n).padStart(2, '0'))
      .join('-');
    this._students.update((list) =>
      list.map((s) =>
        s.classId === classId
          ? {
              ...s,
              present: !absentIds.has(s.id),
              // Lưu lại trong ngày thì thay kết quả cũ, không cộng dồn.
              missed:
                (s.missed ?? 0) -
                (s.lastAttendance === day && !s.present ? 1 : 0) +
                (absentIds.has(s.id) ? 1 : 0),
              sessions: s.lastAttendance === day ? s.sessions : s.sessions + 1,
              lastAttendance: day,
            }
          : s,
      ),
    );
  }

  // Không dùng crypto.randomUUID: hàm đó không có khi mở bằng http qua mạng nội bộ.
  private newId(): string {
    return `new-${++this.lastId}`;
  }

  private patch(id: string, change: Partial<Student>): void {
    this._students.update((list) => list.map((s) => (s.id === id ? { ...s, ...change } : s)));
  }

  private sum(amount: (s: Student) => number): number {
    return this._students().reduce((total, s) => total + amount(s), 0);
  }
}
