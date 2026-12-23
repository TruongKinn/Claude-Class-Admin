import { TenantStore } from '../core/tenant.store';
import { Action } from '../core/action';
import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore, Lead } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';
import { ProGate } from '../shared/pro-gate';

const STEPS = ['Mới', 'Hẹn học thử', 'Đã học thử', 'Đã ghi danh'] as const;

@Component({
  selector: 'app-leads',
  imports: [RouterLink, PageHeader, ProGate, TPipe],
  template: `
    <app-page-header
      heading="Tuyển sinh"
      [sub]="tenant.pro() ? ('{n} khách' | t: { n: center.leads.value().length }) : 'Cần gói Pro'"
    >
      @if (tenant.pro()) {
        <a class="btn primary" routerLink="/owner/leads/new">{{ '+ Thêm khách' | t }}</a>
      }
    </app-page-header>
    <app-pro-gate message="Tuyển sinh chỉ có trong gói Pro.">
      <section class="card list">
        @for (l of center.leads.value(); track l.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ l.name }}</h2>
              <p class="sub">{{ 'Quan tâm {need}' | t: { need: l.need } }}</p>
            </div>
            <span class="tag" [class.good]="l.step >= 2">{{ steps[l.step] | t }}</span>
            @if (l.step < 3) {
              <div class="actions">
                @if (l.step === 2) {
                  <select
                    class="pill"
                    [attr.aria-label]="('Lớp nhận học sinh' | t) + ': ' + l.name"
                    (change)="chosen.set($any($event.target).value)"
                  >
                    @for (c of school.classes.value(); track c.id) {
                      <option [value]="c.id" [selected]="c.id === target()">{{ c.name }}</option>
                    }
                  </select>
                }
                <button
                  type="button"
                  class="btn primary"
                  [disabled]="action.busy() || (l.step === 2 && !target())"
                  [attr.aria-label]="next(l) + ': ' + l.name"
                  (click)="advance(l)"
                >
                  {{ next(l) }}
                </button>
              </div>
            }
          </div>
        } @empty {
          <p class="row sub">
            {{ (center.leads.loading() ? 'Đang tải…' : 'Chưa có khách quan tâm.') | t }}
          </p>
        }
      </section>
    </app-pro-gate>
  `,
})
export class Leads {
  protected readonly center = inject(CenterStore);
  protected readonly tenant = inject(TenantStore);
  protected readonly school = inject(SchoolStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly steps = STEPS;
  protected readonly chosen = signal('');

  constructor() {
    void this.school.classes.reload();
    effect(() => {
      if (this.tenant.pro()) void this.center.leads.reload();
    });
  }

  /** Lớp nhận học sinh ghi danh: lớp đang chọn, mặc định lớp đầu tiên. */
  protected target(): string {
    return this.chosen() || (this.school.classes.value()[0]?.id ?? '');
  }

  protected next(lead: Lead): string {
    if (lead.step === 0) return this.i18n.t('Hẹn học thử');
    if (lead.step === 1) return this.i18n.t('Ghi nhận đã học thử');
    return this.i18n.t('Ghi danh');
  }

  protected async advance(lead: Lead): Promise<void> {
    if (await this.action.run(() => this.center.advanceLead(lead, this.target()))) {
      this.toast.show(this.i18n.t('Đã cập nhật.'));
    }
  }
}
