import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CenterStore } from '../core/center.store';
import { TPipe } from '../core/i18n/i18n';
import { Icon } from './icon';

/** Chỉ hiện nội dung khi đã có gói Pro; chưa có thì mời xem gói. */
@Component({
  selector: 'app-pro-gate',
  imports: [RouterLink, Icon, TPipe],
  template: `
    @if (center.pro()) {
      <ng-content />
    } @else {
      <section class="card locked">
        <app-icon name="lock" />
        <div class="info">
          <h2 class="name">{{ 'Chức năng trả phí' | t }}</h2>
          <p class="sub">{{ message() | t }}</p>
        </div>
        <a class="btn primary" routerLink="/owner/plan">{{ 'Xem gói Pro' | t }}</a>
      </section>
    }
  `,
  styles: `
    .locked {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
    }
    .info {
      flex: 1;
      min-width: 180px;
    }
  `,
})
export class ProGate {
  protected readonly center = inject(CenterStore);
  readonly message = input('Chức năng này chỉ có trong gói Pro.');
}
