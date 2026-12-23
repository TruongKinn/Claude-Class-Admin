import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore, Slot } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { SchoolStore } from '../core/school.store';
import { TeachingStore } from '../core/teaching.store';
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
      @for (x of center.slots(); track x.id) {
        <div class="row">
          <div class="info">
            <h2 class="name">{{ x.day }}, {{ x.time }}, {{ x.room | t }}</h2>
            <p class="sub">{{ className(x) }}</p>
          </div>
          @if (x.status) {
            <span class="tag">{{ x.status | t }}</span>
          }
          <div class="actions">
            @if (x.status === 'Nghỉ') {
              <button
                type="button"
                class="btn primary"
                [attr.aria-label]="('Xếp học bù Chủ nhật' | t) + ': ' + className(x)"
                (click)="makeUp(x)"
              >
                {{ 'Xếp học bù Chủ nhật' | t }}
              </button>
            } @else {
              <button
                type="button"
                class="btn primary"
                [attr.aria-label]="('Báo nghỉ buổi' | t) + ': ' + className(x) + ', ' + x.day"
                (click)="cancel(x)"
              >
                {{ 'Báo nghỉ buổi' | t }}
              </button>
            }
          </div>
        </div>
      } @empty {
        <p class="row sub">{{ 'Chưa xếp buổi học nào.' | t }}</p>
      }
    </section>
  `,
})
export class Slots {
  protected readonly center = inject(CenterStore);
  private readonly school = inject(SchoolStore);
  private readonly teaching = inject(TeachingStore);
  private readonly toast = inject(Toast);
  private readonly i18n = inject(I18n);

  protected className(slot: Slot): string {
    return this.school.classById(slot.classId)?.name ?? '';
  }

  protected cancel(slot: Slot): void {
    this.center.updateSlot(slot.id, { status: 'Nghỉ' });
    this.teaching.notify(`${this.className(slot)}: nghỉ buổi ${slot.day}.`);
    this.toast.show(this.i18n.t('Đã báo nghỉ.'));
  }

  protected makeUp(slot: Slot): void {
    const clash = this.center
      .slots()
      .some(
        (x) => x.id !== slot.id && x.day === 'CN' && x.time === slot.time && x.room === slot.room,
      );
    if (clash) {
      this.toast.show(this.i18n.t('Trùng phòng: đã có lớp vào giờ này.'));
      return;
    }
    this.center.updateSlot(slot.id, { status: 'Học bù', day: 'CN' });
    this.teaching.notify(`${this.className(slot)}: học bù Chủ nhật ${slot.time}.`);
    this.toast.show(this.i18n.t('Đã xếp học bù.'));
  }
}
