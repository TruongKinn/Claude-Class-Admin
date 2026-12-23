import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { I18n, TPipe } from '../core/i18n/i18n';
import { Student } from '../core/models';
import { SchoolStore } from '../core/school.store';
import { Toast } from '../core/toast';
import { Icon } from '../shared/icon';
import { PageHeader } from '../shared/page-header';
import { OWNER_TABLE } from './owner-table';

@Component({
  selector: 'app-risk',
  imports: [RouterLink, PageHeader, Icon, TPipe],
  template: `
    <app-page-header heading="Sắp nghỉ học?" sub="Gọi sớm để giữ học sinh" />
    <div class="stack">
      <section class="card list table">
        @for (s of risky(); track s.id) {
          <div class="row">
            @if (center.pro()) {
              <span class="avatar" aria-hidden="true">{{ s.name[0] }}</span>
              <h2 class="name">{{ s.name }}</h2>
              <p class="sub">
                @if (s.missed) {
                  {{ 'Đã vắng {n} buổi' | t: { n: s.missed } }}
                } @else {
                  {{ 'Vắng hôm nay' | t }}
                }
                @if (store.dueOf(s) > 0) {
                  , {{ 'chưa đóng học phí' | t }}
                }
              </p>
            } @else {
              <h2 class="name">{{ 'Học sinh thứ {n}' | t: { n: $index + 1 } }}</h2>
              <p class="sub">{{ 'Tên và lý do có trong gói Pro' | t }}</p>
            }
            <span class="mark"
              ><span class="tag">{{ ((s.missed ?? 0) > 1 ? 'Cao' : 'Vừa') | t }}</span></span
            >
            @if (center.pro()) {
              <div class="actions">
                <button
                  type="button"
                  class="btn primary"
                  [attr.aria-label]="'Nhắn hỏi thăm {n}' | t: { n: s.name }"
                  (click)="greet()"
                >
                  {{ 'Nhắn hỏi thăm' | t }}
                </button>
                <a
                  class="btn"
                  [routerLink]="['/students', s.id]"
                  [attr.aria-label]="'Hồ sơ của {n}' | t: { n: s.name }"
                  >{{ 'Hồ sơ' | t }}</a
                >
              </div>
            }
          </div>
        } @empty {
          <p class="row sub">{{ 'Chưa có học sinh nào cần chú ý.' | t }}</p>
        }
      </section>
      @if (!center.pro()) {
        <a class="btn primary" routerLink="/owner/plan"
          ><app-icon name="lock" [size]="16" />&nbsp;{{ 'Mở danh sách với gói Pro (Pro)' | t }}</a
        >
      }
    </div>
  `,
  styles: OWNER_TABLE,
})
export class Risk {
  protected readonly store = inject(SchoolStore);
  protected readonly center = inject(CenterStore);
  private readonly i18n = inject(I18n);
  private readonly toast = inject(Toast);

  protected readonly risky = computed<Student[]>(() =>
    this.store.students().filter((s) => (s.missed ?? 0) > 0 || !s.present),
  );

  protected greet(): void {
    this.toast.show(this.i18n.t('Đã gửi lời hỏi thăm (giả lập).'));
  }
}
