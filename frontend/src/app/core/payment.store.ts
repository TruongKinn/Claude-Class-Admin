import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Api } from './api';
import { Session } from './session';
import { readStorage, writeStorage } from './storage';
import { TenantStore } from './tenant.store';
import { SchoolStore } from './school.store';

export interface Order {
  id: string;
  kind: 'TUITION' | 'PLAN';
  amount: number;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED';
  provider: string;
  payUrl: string | null;
  qrContent: string;
  expiresAt: string;
}

export const LAST_ORDER_KEY = 'class-admin.order';

// Không dùng crypto.randomUUID: hàm đó không có khi mở bằng http qua mạng nội bộ.
const newKey = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');

@Injectable({ providedIn: 'root' })
export class PaymentStore {
  private readonly api = inject(Api);
  private readonly school = inject(SchoolStore);
  private readonly tenant = inject(TenantStore);
  /** Cùng một ý định trả tiền dùng lại khóa, nên bấm lại hay mất mạng không tạo đơn thứ hai. */
  private readonly keys = new Map<string, string>();

  constructor() {
    inject(Session).onReset(() => {
      this.keys.clear();
      writeStorage(LAST_ORDER_KEY, null);
    });
  }

  tuition(studentId: string): Promise<Order> {
    return this.create(`tuition:${studentId}`, '/payments/tuition', { studentId });
  }

  plan(): Promise<Order> {
    return this.create('plan', '/payments/plan', {});
  }

  async get(id: string, silent = false): Promise<Order> {
    return this.settle(
      await this.api.get<Order>(`/payments/${encodeURIComponent(id)}`, { silent }),
    );
  }

  async sandboxComplete(id: string, success: boolean): Promise<Order> {
    await this.api.post(`/payments/${id}/sandbox-complete`, { success });
    return this.get(id);
  }

  lastOrderId(): string | null {
    return readStorage(LAST_ORDER_KEY);
  }

  private async create(intent: string, path: string, body: object): Promise<Order> {
    const key = this.keys.get(intent) ?? newKey();
    this.keys.set(intent, key);
    try {
      const order = await this.api.post<Order>(path, body, {
        headers: { 'Idempotency-Key': key },
      });
      writeStorage(LAST_ORDER_KEY, order.id);
      // Đơn đã kết thúc (khóa cũ trả lại đơn cũ) thì lần sau tạo đơn mới.
      if (order.status !== 'PENDING') this.keys.delete(intent);
      return order;
    } catch (error) {
      // Máy chủ từ chối rõ ràng thì bỏ khóa; mất mạng hoặc 5xx thì giữ để thử lại an toàn.
      if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500) {
        this.keys.delete(intent);
      }
      throw error;
    }
  }

  /** Đơn đã xong: bỏ khóa và nạp lại phần bị ảnh hưởng. */
  private settle(order: Order): Order {
    if (order.status === 'PENDING') return order;
    this.keys.clear();
    if (order.status === 'PAID') {
      if (order.kind === 'PLAN') void this.tenant.info.refresh();
      else void this.school.refreshStudents();
    }
    return order;
  }
}
