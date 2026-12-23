import { Injectable, computed, inject } from '@angular/core';
import { Api } from './api';
import { Remote } from './remote';
import { Session } from './session';

export interface Submission {
  studentId: string;
  answer: string;
  score: number | null;
}
export interface Homework {
  id: string;
  classId: string;
  title: string;
  /** Hạn nộp, yyyy-MM-dd. */
  due: string;
  submissions: Submission[];
}
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export interface Leave {
  id: string;
  studentId: string;
  studentName: string;
  date: string;
  reason: string;
  status: LeaveStatus;
}
export interface Notice {
  id: string;
  body: string;
  createdAt: string;
}
export interface Question {
  id: string;
  body: string;
  level: 'EASY' | 'MEDIUM' | 'HARD';
}
export interface Exam {
  id: string;
  name: string;
  questionCount: number;
  open: boolean;
}
export interface Doc {
  id: string;
  name: string;
  shared: boolean;
}

export const submissionOf = (h: Homework, studentId: string): Submission | undefined =>
  h.submissions.find((s) => s.studentId === studentId);

export const isGraded = (sub: Submission): boolean => sub.score !== null && sub.score !== undefined;

/** Học tập: bài tập, đơn nghỉ, thông báo, điểm, đề thi, tài liệu. */
@Injectable({ providedIn: 'root' })
export class TeachingStore {
  private readonly api = inject(Api);

  readonly homeworks = new Remote<Homework[]>([], () => this.api.get('/homeworks'));
  readonly leaves = new Remote<Leave[]>([], () => this.api.get('/leaves'));
  readonly notices = new Remote<Notice[]>([], () => this.api.get('/notices'));
  readonly markList = new Remote<{ studentId: string; score: number }[]>([], () =>
    this.api.get('/marks'),
  );
  /** Điểm kiểm tra tháng, theo mã học sinh. */
  readonly marks = computed<Record<string, number>>(() =>
    Object.fromEntries(this.markList.value().map((m) => [m.studentId, m.score])),
  );
  readonly questions = new Remote<Question[]>([], () => this.api.get('/questions'));
  readonly exams = new Remote<Exam[]>([], () => this.api.get('/exams'));
  readonly openExams = new Remote<Exam[]>([], () => this.api.get('/exams/open'));
  readonly docs = new Remote<Doc[]>([], () => this.api.get('/documents'));

  constructor() {
    inject(Session).onReset(() => {
      for (const part of [
        this.homeworks,
        this.leaves,
        this.notices,
        this.markList,
        this.questions,
        this.exams,
        this.openExams,
        this.docs,
      ]) {
        part.reset();
      }
    });
  }

  async addHomework(classId: string, title: string, due: string): Promise<void> {
    await this.api.post('/homeworks', { classId, title, due });
    await this.homeworks.refresh();
  }

  async submit(homeworkId: string, answer: string): Promise<void> {
    await this.api.post(`/homeworks/${homeworkId}/submission`, { answer });
    await this.homeworks.refresh();
  }

  async grade(homeworkId: string, studentId: string, score: number): Promise<void> {
    await this.api.put(`/homeworks/${homeworkId}/submissions/${studentId}/score`, { score });
    await this.homeworks.refresh();
  }

  async requestLeave(studentId: string, date: string, reason: string): Promise<void> {
    await this.api.post('/leaves', { studentId, date, reason });
    await this.leaves.refresh();
  }

  async decideLeave(id: string, approve: boolean): Promise<void> {
    await this.api.post(`/leaves/${id}/decide`, { approve });
    await this.leaves.refresh();
  }

  async setMark(studentId: string, score: number): Promise<void> {
    await this.api.put(`/marks/${studentId}`, { score });
    await this.markList.refresh();
  }

  async addQuestion(body: string): Promise<void> {
    await this.api.post('/questions', { body });
    await this.questions.refresh();
  }

  async removeQuestion(id: string): Promise<void> {
    await this.api.delete(`/questions/${id}`);
    await this.questions.refresh();
  }

  async createExam(): Promise<void> {
    await this.api.post('/exams');
    await this.exams.refresh();
  }

  async toggleExam(id: string): Promise<void> {
    await this.api.post(`/exams/${id}/toggle`);
    await this.exams.refresh();
  }

  async addDoc(name: string): Promise<void> {
    await this.api.post('/documents', { name });
    await this.docs.refresh();
  }

  async toggleDoc(id: string): Promise<void> {
    await this.api.post(`/documents/${id}/toggle`);
    await this.docs.refresh();
  }
}
