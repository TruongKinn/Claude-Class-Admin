import { Component, computed, inject } from '@angular/core';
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
      [sub]="center.pro() ? ('{n} khách' | t: { n: center.leads().length }) : 'Cần gói Pro'"
    >
      @if (center.pro()) {
        <a class="btn primary" routerLink="/owner/leads/new">{{ '+ Thêm khách' | t }}</a>
      }
    </app-page-header>
    <app-pro-gate message="Tuyển sinh chỉ có trong gói Pro.">
      <section class="card list">
        @for (l of center.leads(); track l.id) {
          <div class="row">
            <div class="info">
              <h2 class="name">{{ l.name }}</h2>
              <p class="sub">{{ 'Quan tâm {need}' | t: { need: l.need } }}</p>
            </div>
            <span class="tag" [class.good]="l.step >= 2">{{ steps[l.step] | t }}</span>
            @if (l.step < 3) {
              <div class="actions">
                <button
                  type="button"
                  class="btn primary"
                  [attr.aria-label]="next(l) + ': ' + l.name"
                  (click)="advance(l)"
                >
                  {{ next(l) }}
                </button>
              </div>
            }
          </div>
        } @empty {
          <p class="row sub">{{ 'Chưa có khách quan tâm.' | t }}</p>
        }
      </section>
    </app-pro-gate>
  `,
})
export class Leads {
  protected readonly center = inject(CenterStore);
  private readonly school = inject(SchoolStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly steps = STEPS;
  /** Lớp nhận học sinh ghi danh: lớp đầu tiên. */
  private readonly target = computed(() => this.school.classes()[0]);

  protected next(lead: Lead): string {
    if (lead.step === 0) return this.i18n.t('Hẹn học thử');
    if (lead.step === 1) return this.i18n.t('Ghi nhận đã học thử');
    return this.i18n.t('Ghi danh vào {name}', { name: this.target().name.split(',')[0] });
  }

  protected advance(lead: Lead): void {
    this.center.advanceLead(lead.id, this.target().id);
    this.toast.show(this.i18n.t('Đã cập nhật.'));
  }
}
