import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { TPipe } from '../core/i18n/i18n';
import { ROLE_NAME } from '../core/models';
import { Session } from '../core/session';
import { TenantStore } from '../core/tenant.store';
import { Theme } from '../core/theme';
import { Icon } from '../shared/icon';
import { NavGroup, NavItem, SIDEBAR, TABS } from './menu';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, TPipe],
  template: `
    <aside>
      <div class="brand">
        <strong>{{ 'Lớp học thêm' | t }}</strong>
        <span class="sub">{{ 'Vai: ' + roleName() | t }}</span>
        <span class="sub">{{ session.user()?.fullName }}</span>
      </div>
      <nav [attr.aria-label]="'Menu chính' | t">
        @for (group of groups(); track $index) {
          @if (group.label) {
            <button
              type="button"
              class="group"
              [class.inside]="holds(group) && !isOpen(group)"
              [attr.aria-expanded]="isOpen(group)"
              (click)="toggle(group)"
            >
              <app-icon [name]="group.icon!" [size]="18" />
              <span>{{ group.label | t }}</span>
              <app-icon [name]="isOpen(group) ? 'down' : 'right'" [size]="16" />
            </button>
          }
          @if (!group.label || isOpen(group)) {
            <div [class.kids]="group.label">
              @for (item of group.items; track item.url) {
                <a
                  [routerLink]="item.url"
                  routerLinkActive="active"
                  ariaCurrentWhenActive="page"
                  [routerLinkActiveOptions]="{ exact: !!item.exact }"
                >
                  <app-icon [name]="item.icon" [size]="18" />{{ item.label | t }}
                </a>
              }
            </div>
          }
        }
      </nav>
      <a class="btn" routerLink="/password">{{ 'Đổi mật khẩu' | t }}</a>
      <button type="button" class="btn" (click)="leave()">{{ 'Đăng xuất' | t }}</button>
    </aside>
    <main [class.large]="theme.appearance().largeText"><router-outlet /></main>
    <nav class="tabs" [attr.aria-label]="'Menu chính' | t">
      @for (item of tabs(); track item.url) {
        <a
          [routerLink]="item.url"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          [routerLinkActiveOptions]="{ exact: !!item.exact }"
        >
          <app-icon [name]="item.icon" />{{ item.label | t }}
        </a>
      }
      <button type="button" (click)="leave()"><app-icon name="right" />{{ 'Đăng xuất' | t }}</button>
    </nav>
  `,
  styles: `
    :host {
      display: flex;
      height: 100dvh;
    }
    aside {
      flex: none;
      width: 240px;
      padding: 20px 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: var(--surface);
      border-right: 1px solid var(--line);
    }
    .brand {
      padding: 0 10px;
      display: flex;
      flex-direction: column;
    }
    .brand strong {
      font-family: var(--head);
      font-size: 20px;
      font-weight: 800;
    }
    aside > a.btn {
      flex: none;
    }
    aside nav {
      flex: 1;
      min-height: 0;
      overflow: auto;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .group,
    aside a {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      min-height: 36px;
      padding: 0 10px;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--text);
      font-size: 13px;
      font-weight: 800;
      text-align: left;
      text-decoration: none;
    }
    .group span {
      flex: 1;
    }
    .group.inside {
      background: var(--soft);
    }
    .kids {
      margin-left: 18px;
      padding-left: 8px;
      border-left: 1px solid var(--line);
    }
    .kids a {
      font-weight: 500;
    }
    aside a.active {
      background: var(--pri);
      color: var(--on-pri);
      font-weight: 800;
    }
    main {
      flex: 1;
      min-width: 0;
      min-height: 0;
      overflow: auto;
      padding: 0 28px 28px;
    }
    main.large {
      zoom: 1.12;
    }
    .tabs {
      display: none;
    }
    @media (max-width: 860px) {
      :host {
        flex-direction: column;
        padding-top: env(safe-area-inset-top);
      }
      aside {
        display: none;
      }
      main {
        padding: 0 16px 20px;
      }
      .tabs {
        display: flex;
        gap: 2px;
        padding: 6px 6px calc(6px + env(safe-area-inset-bottom));
        background: var(--surface);
        border-top: 1px solid var(--line);
      }
      .tabs :is(a, button) {
        flex: 1;
        min-width: 0;
        min-height: 52px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        border: 0;
        border-radius: var(--rb);
        background: transparent;
        color: var(--muted);
        font-size: 11px;
        font-weight: 700;
        text-align: center;
        text-decoration: none;
      }
      .tabs a.active {
        background: var(--soft);
        color: var(--text);
      }
    }
  `,
})
export class Shell {
  protected readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly theme = inject(Theme);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  private readonly toggled = signal<Record<string, boolean>>({});

  protected readonly groups = computed(() => {
    const role = this.session.role();
    return role ? SIDEBAR[role] : [];
  });
  protected readonly tabs = computed<NavItem[]>(() => {
    const role = this.session.role();
    return role ? TABS[role] : [];
  });
  protected readonly roleName = computed(() => ROLE_NAME[this.session.role() ?? 'owner']);

  constructor() {
    // Gói và giá dùng ở nhiều trang; quản trị nền tảng không thuộc trung tâm nào.
    if (this.session.role() !== 'admin') void inject(TenantStore).info.reload();
  }

  protected holds(group: NavGroup): boolean {
    return group.items.some((i) => this.url() === i.url || this.url().startsWith(i.url + '/'));
  }

  /** Mặc định mở nhóm đang chứa trang hiện tại. */
  protected isOpen(group: NavGroup): boolean {
    return this.toggled()[group.label!] ?? this.holds(group);
  }

  protected toggle(group: NavGroup): void {
    const open = !this.isOpen(group);
    this.toggled.update((t) => ({ ...t, [group.label!]: open }));
  }

  protected leave(): void {
    void this.session.logout();
  }
}
