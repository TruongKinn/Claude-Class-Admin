import { Injectable, computed, inject } from '@angular/core';
import { Api } from './api';
import { Remote } from './remote';
import { Session } from './session';

export interface Tenant {
  id: string;
  name: string;
  plan: 'FREE' | 'PRO';
  pro: boolean;
  proUntil: string | null;
  trialUsed: boolean;
  pricePerSession: number;
  classLimit: number | null;
}

/** Trung tâm của người đang đăng nhập: gói, giá, giới hạn. Quản trị nền tảng không có. */
@Injectable({ providedIn: 'root' })
export class TenantStore {
  private readonly api = inject(Api);
  readonly info = new Remote<Tenant | null>(null, () => this.api.get<Tenant>('/tenant'));
  readonly pro = computed(() => this.info.value()?.pro ?? false);
  readonly price = computed(() => this.info.value()?.pricePerSession ?? 0);
  readonly name = computed(() => this.info.value()?.name ?? '');

  constructor() {
    inject(Session).onReset(() => this.info.reset());
  }

  async trial(): Promise<void> {
    await this.api.post('/tenant/trial');
    await this.info.reload();
  }

  async update(change: { name?: string; pricePerSession?: number }): Promise<void> {
    await this.api.patch('/tenant', change);
    await this.info.reload();
  }
}
