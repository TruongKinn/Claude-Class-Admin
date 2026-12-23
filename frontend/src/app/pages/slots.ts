import { Action } from '../core/action';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore, Slot } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Toast } from '../core/toast';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-slots',
  imports: [RouterLink, PageHeader, TPipe],
  template: `
    <app-page-header heading="Thời khóa biểu" sub="Theo buổi trong tuần">
      <a class="btn primary" routerLink="/owner/slots/new">{{ '+ Xếp buổi học' | t }}</a>
    </app-page-header>
    <section class="card list">
      @for (x of center.slots.value(); track x.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ x.day }}, {{ x.time }}, {{ x.room | t }}</h2>
            <p class="sub">{{ x.className }}</p>
          </div>
          @if (x.status !== 'NORMAL') {
            <span class="tag">{{ label[x.status] | t }}</span>
          }
          <div class="actions">
            @if (x.status === 'OFF') {
              <button
                type="button"
                class="btn primary"
                [disabled]="action.busy()"
                [attr.aria-label]="('Xếp học bù Chủ nhật' | t) + ': ' + x.className"
                (click)="makeUp(x)"
              >
                {{ 'Xếp học bù Chủ nhật' | t }}
              </button>
            } @else if (x.status === 'NORMAL') {
              <button
                type="button"
                class="btn primary"
                [disabled]="action.busy()"
                [attr.aria-label]="('Báo nghỉ buổi' | t) + ': ' + x.className + ', ' + x.day"
                (click)="cancel(x)"
              >
                {{ 'Báo nghỉ buổi' | t }}
              </button>
            }
          </div>
        </div>
      } @empty {
        <p class="row sub">
          {{ (center.slots.loading() ? 'Đang tải…' : 'Chưa xếp buổi học nào.') | t }}
        </p>
      }
    </section>
  `,
})
export class Slots {
  protected readonly center = inject(CenterStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);
  protected readonly action = new Action();
  protected readonly label = { NORMAL: '', OFF: 'Nghỉ', MAKEUP: 'Học bù' };

  constructor() {
    void this.center.slots.reload();
  }

  protected async cancel(slot: Slot): Promise<void> {
    if (await this.action.run(() => this.center.cancelSlot(slot.id))) {
      this.toast.show(this.i18n.t('Đã báo nghỉ.'));
    }
  }

  protected async makeUp(slot: Slot): Promise<void> {
    if (await this.action.run(() => this.center.makeUpSlot(slot.id))) {
      this.toast.show(this.i18n.t('Đã xếp học bù.'));
    }
  }
}
