import { ChildPicker } from '../shared/child-picker';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../core/i18n/i18n';
import {
  PAYMENT_LABEL,
  PAYMENT_TONE,
  currentMonth,
  formatMoney,
  paymentStatus,
} from '../core/models';
import { SchoolStore } from '../core/school.store';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-parent-home',
  imports: [RouterLink, ChildPicker, PageHeader, TPipe],
  template: `
    @if (student(); as s) {
      <app-page-header heading="Con của bạn" [sub]="s.name + ', ' + className()" />
      <div class="stack">
        <app-child-picker />
        <section class="hero">
          <p class="label">{{ 'Tháng {n} con đã học' | t: { n: month } }}</p>
          <p class="amount">{{ '{n} buổi' | t: { n: s.sessions } }}</p>
          <p class="label">{{ s.note || ('Chưa có nhận xét mới' | t) }}</p>
          <div class="actions">
            <a class="btn accent" [routerLink]="['/students', s.id, 'report']">{{
              'Mở sổ liên lạc' | t
            }}</a>
          </div>
        </section>
        <section class="card list">
          <div class="row">
            <div class="info">
              <h2 class="name">{{ 'Nhận xét của giáo viên' | t }}</h2>
              <p class="sub">{{ s.note || ('Chưa có' | t) }}</p>
            </div>
          </div>
          <div class="row">
            <div class="info">
              <h2 class="name">{{ 'Học phí tháng {n}' | t: { n: month } }}</h2>
              <p class="sub">{{ fee() }}</p>
            </div>
            <span class="tag" [class]="tone()">{{ label() | t }}</span>
            <div class="actions">
              <a class="btn primary" routerLink="/parent/fee">{{ 'Đóng học phí' | t }}</a>
            </div>
          </div>
          <div class="row">
            <div class="info">
              <h2 class="name">{{ 'Con nghỉ học?' | t }}</h2>
              <p class="sub">{{ 'Gửi đơn cho giáo viên' | t }}</p>
            </div>
            <div class="actions">
              <a class="btn primary" routerLink="/parent/leave">{{ 'Xin nghỉ' | t }}</a>
            </div>
          </div>
        </section>
      </div>
    }
  `,
})
export class ParentHome {
  private readonly school = inject(SchoolStore);
  protected readonly month = currentMonth();
  protected readonly student = this.school.child;
  protected readonly className = computed(
    () => this.school.classById(this.student()?.classId ?? '')?.name ?? '',
  );
  protected readonly fee = computed(() => formatMoney(this.student()?.fee ?? 0));
  private readonly status = computed(() => {
    const s = this.student();
    return s ? paymentStatus(s) : 'none';
  });
  protected readonly label = computed(() => PAYMENT_LABEL[this.status()]);
  protected readonly tone = computed(() => PAYMENT_TONE[this.status()]);

  constructor() {
    void this.school.students.reload();
    void this.school.classes.reload();
  }
}
