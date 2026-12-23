import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Action } from '../core/action';
import { Api } from '../core/api';
import { TPipe } from '../core/i18n/i18n';
import { PageHeader } from '../shared/page-header';

export interface Run {
  id: string;
  trigger: 'SCHEDULE' | 'MANUAL';
  status: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'RETRY' | 'DEAD';
  attempt: number;
  createdAt: string;
  message: string | null;
}
export interface Job {
  name: string;
  description: string;
  cron: string;
  enabled: boolean;
  nextRunAt: string;
  last: Run | null;
}
interface Sync {
  synced: number;
  pending: number;
  error: number;
}

const STATUS = {
  QUEUED: 'Đang chờ',
  RUNNING: 'Đang chạy',
  SUCCEEDED: 'Thành công',
  RETRY: 'Sẽ thử lại',
  DEAD: 'Thất bại',
} as const;

/** Giám sát job: bật/tắt, chạy ngay, xem lịch sử, và tình trạng đồng bộ Keycloak. */
@Component({
  selector: 'app-jobs',
  imports: [PageHeader, DatePipe, TPipe],
  template: `
    <app-page-header heading="Công việc định kỳ" sub="" back="/admin" />
    <section class="card">
      @if (sync(); as s) {
        <p>
          {{ 'Tài khoản đã đồng bộ' | t }}: <strong>{{ s.synced }}</strong> · {{ 'đang chờ' | t }}:
          <strong>{{ s.pending }}</strong> · {{ 'lỗi' | t }}:
          <strong>{{ s.error }}</strong>
        </p>
      }
      <button type="button" class="pill" (click)="load()">{{ 'Làm mới' | t }}</button>
    </section>
    @for (job of jobs(); track job.name) {
      <section class="card">
        <h3>{{ job.description | t }}</h3>
        <p class="sub">{{ job.name }} · {{ job.cron }}</p>
        <p class="sub">
          @if (job.enabled) {
            {{ 'Lần tới' | t }}: {{ job.nextRunAt | date: 'dd/MM HH:mm:ss' }}
          } @else {
            {{ 'Đang tắt' | t }}
          }
        </p>
        @if (job.last; as last) {
          <p>
            <strong>{{ label(last) | t }}</strong> · {{ last.createdAt | date: 'dd/MM HH:mm:ss' }}
            @if (last.message) {
              · {{ last.message }}
            }
          </p>
        }
        <div class="actions">
          <button type="button" class="pill" [disabled]="action.busy()" (click)="run(job)">
            {{ 'Chạy ngay' | t }}
          </button>
          <button type="button" class="pill" [disabled]="action.busy()" (click)="toggle(job)">
            {{ (job.enabled ? 'Tắt' : 'Bật') | t }}
          </button>
          <button type="button" class="pill" (click)="history(job)">{{ 'Lịch sử' | t }}</button>
        </div>
        @if (open() === job.name) {
          @for (item of runs(); track item.id) {
            <p class="sub">
              {{ item.createdAt | date: 'dd/MM HH:mm:ss' }} · {{ label(item) | t }} ·
              {{ 'lần' | t }} {{ item.attempt }} · {{ item.message }}
            </p>
          } @empty {
            <p class="sub">{{ 'Chưa chạy lần nào.' | t }}</p>
          }
        }
      </section>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .card {
      padding: 14px 16px;
    }
    .actions {
      margin-top: 8px;
    }
  `,
})
export class Jobs {
  private readonly api = inject(Api);
  protected readonly action = new Action();
  protected readonly jobs = signal<Job[]>([]);
  protected readonly sync = signal<Sync | null>(null);
  protected readonly open = signal('');
  protected readonly runs = signal<Run[]>([]);

  constructor() {
    void this.load();
  }

  protected label(run: Run): string {
    return STATUS[run.status];
  }

  protected async load(): Promise<void> {
    try {
      const [jobs, sync] = await Promise.all([
        this.api.get<Job[]>('/admin/jobs'),
        this.api.get<Sync>('/admin/sync'),
      ]);
      this.jobs.set(jobs);
      this.sync.set(sync);
    } catch {
      // Interceptor đã hiện lỗi.
    }
  }

  protected run(job: Job): void {
    void this.action.run(async () => {
      await this.api.post(`/admin/jobs/${job.name}/run`);
      // Job chạy qua Kafka nên chờ một nhịp rồi tải lại.
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await this.load();
    });
  }

  protected toggle(job: Job): void {
    void this.action.run(async () => {
      await this.api.patch(`/admin/jobs/${job.name}`, { enabled: !job.enabled });
      await this.load();
    });
  }

  protected async history(job: Job): Promise<void> {
    if (this.open() === job.name) {
      this.open.set('');
      return;
    }
    this.runs.set(await this.api.get<Run[]>(`/admin/jobs/${job.name}/runs`));
    this.open.set(job.name);
  }
}
