import { Injectable, signal } from '@angular/core';

export interface Submission {
  answer: string;
  score?: number;
}
export interface Homework {
  id: string;
  classId: string;
  title: string;
  /** Hạn nộp, dạng dd/MM. */
  due: string;
  /** Bài đã nộp, theo mã học sinh. */
  subs: Record<string, Submission>;
}
export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export interface Leave {
  id: string;
  studentId: string;
  date: string;
  reason: string;
  status: LeaveStatus;
}
export interface Question {
  id: string;
  text: string;
  level: 'Dễ' | 'Vừa' | 'Khó';
}
export interface Exam {
  id: string;
  name: string;
  questions: number;
  open: boolean;
}
export interface Doc {
  id: string;
  name: string;
  shared: boolean;
}

/** Học tập: bài tập, đơn nghỉ, thông báo, điểm, đề thi, tài liệu. Dữ liệu mẫu trong bộ nhớ. */
@Injectable({ providedIn: 'root' })
export class TeachingStore {
  private lastId = 0;
  private readonly _homeworks = signal<Homework[]>([
    {
      id: 'h1',
      classId: 'A',
      title: 'Phương trình bậc hai',
      due: '25/12',
      subs: { '1': { answer: 'x = 2 hoặc x = 3' } },
    },
  ]);
  private readonly _leaves = signal<Leave[]>([]);
  private readonly _notices = signal<string[]>(['Lớp nghỉ lễ ngày 01/01.']);
  private readonly _marks = signal<Record<string, number>>({});
  private readonly _questions = signal<Question[]>([
    { id: 'q1', text: 'Giải phương trình x² − 5x + 6 = 0', level: 'Dễ' },
    { id: 'q2', text: 'Chứng minh tứ giác nội tiếp', level: 'Khó' },
  ]);
  private readonly _exams = signal<Exam[]>([
    { id: 'e1', name: 'Kiểm tra 15 phút', questions: 1, open: false },
  ]);
  private readonly _docs = signal<Doc[]>([
    { id: 'd1', name: 'Công thức hình học 9', shared: true },
  ]);

  readonly homeworks = this._homeworks.asReadonly();
  readonly leaves = this._leaves.asReadonly();
  /** Mới nhất đứng đầu. */
  readonly notices = this._notices.asReadonly();
  /** Điểm kiểm tra tháng, theo mã học sinh. */
  readonly marks = this._marks.asReadonly();
  readonly questions = this._questions.asReadonly();
  readonly exams = this._exams.asReadonly();
  readonly docs = this._docs.asReadonly();

  homeworkById(id: string): Homework | undefined {
    return this._homeworks().find((h) => h.id === id);
  }

  addHomework(classId: string, title: string, due: string): void {
    this._homeworks.update((l) => [...l, { id: this.newId(), classId, title, due, subs: {} }]);
  }

  submit(homeworkId: string, studentId: string, answer: string): void {
    this.patchSub(homeworkId, studentId, { answer });
  }

  grade(homeworkId: string, studentId: string, score: number): void {
    const sub = this.homeworkById(homeworkId)?.subs[studentId];
    if (sub) this.patchSub(homeworkId, studentId, { ...sub, score });
  }

  requestLeave(studentId: string, date: string, reason: string): void {
    this._leaves.update((l) => [
      ...l,
      { id: this.newId(), studentId, date, reason, status: 'pending' },
    ]);
  }

  decideLeave(id: string, status: Exclude<LeaveStatus, 'pending'>): void {
    const leave = this._leaves().find((x) => x.id === id);
    if (!leave) return;
    this._leaves.update((l) => l.map((x) => (x.id === id ? { ...x, status } : x)));
    const result = status === 'approved' ? 'đã duyệt' : 'từ chối';
    this.notify(`Đơn xin nghỉ ngày ${leave.date}: ${result}.`);
  }

  notify(text: string): void {
    this._notices.update((l) => [text, ...l]);
  }

  setMark(studentId: string, mark: number): void {
    this._marks.update((m) => ({ ...m, [studentId]: mark }));
  }

  addQuestion(text: string): void {
    this._questions.update((l) => [...l, { id: this.newId(), text, level: 'Vừa' }]);
  }

  removeQuestion(id: string): void {
    this._questions.update((l) => l.filter((q) => q.id !== id));
  }

  createExam(): void {
    this._exams.update((l) => [
      ...l,
      {
        id: this.newId(),
        name: 'Đề số ' + (l.length + 1),
        questions: this._questions().length,
        open: false,
      },
    ]);
  }

  toggleExam(id: string): void {
    this._exams.update((l) => l.map((x) => (x.id === id ? { ...x, open: !x.open } : x)));
  }

  addDoc(name: string): void {
    this._docs.update((l) => [...l, { id: this.newId(), name, shared: false }]);
  }

  toggleDoc(id: string): void {
    this._docs.update((l) => l.map((x) => (x.id === id ? { ...x, shared: !x.shared } : x)));
  }

  private patchSub(homeworkId: string, studentId: string, sub: Submission): void {
    this._homeworks.update((l) =>
      l.map((h) => (h.id === homeworkId ? { ...h, subs: { ...h.subs, [studentId]: sub } } : h)),
    );
  }

  private newId(): string {
    return `t-${++this.lastId}`;
  }
}
