import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Role } from '../core/models';
import { Session } from '../core/session';
import { Theme } from '../core/theme';
import { Icon, IconName } from '../shared/icon';

interface NavItem {
  url: string;
  label: string;
  icon: IconName;
  exact: boolean;
}

const MENUS: Record<Role, NavItem[]> = {
  owner: [
    { url: '/owner', label: 'Tổng quan', icon: 'home', exact: true },
    { url: '/owner/classes', label: 'Lớp học', icon: 'classes', exact: false },
    { url: '/owner/fees', label: 'Học phí', icon: 'fees', exact: false },
  ],
  teacher: [{ url: '/teacher', label: 'Lịch dạy', icon: 'home', exact: false }],
};

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  template: `
    <aside>
      <div class="brand">
        <strong>Lớp học thêm</strong>
        <span class="sub">Vai: {{ roleName() }}</span>
      </div>
      <nav aria-label="Menu chính">
        @for (item of menu(); track item.url) {
          <a
            [routerLink]="item.url"
            routerLinkActive="active"
            ariaCurrentWhenActive="page"
            [routerLinkActiveOptions]="{ exact: item.exact }"
          >
            <app-icon [name]="item.icon" />{{ item.label }}
          </a>
        }
      </nav>
      <button type="button" class="btn" (click)="leave()">Đổi vai</button>
    </aside>
    <main [class.large]="theme.appearance().largeText"><router-outlet /></main>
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
      gap: 14px;
      background: var(--surface);
      border-right: 1px solid var(--line);
    }
    .brand {
      padding: 0 10px;
      display: flex;
      flex-direction: column;
    }
    .brand strong {
      font-size: 20px;
      font-weight: 800;
    }
    nav {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    nav a {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      padding: 0 10px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 800;
      color: var(--text);
      text-decoration: none;
    }
    nav a.active {
      background: var(--pri);
      color: var(--on-pri);
    }
    main {
      flex: 1;
      min-width: 0;
      overflow: auto;
      padding: 0 28px 28px;
    }
    main.large {
      zoom: 1.12;
    }
    @media (max-width: 860px) {
      :host {
        flex-direction: column-reverse;
      }
      aside {
        width: auto;
        flex-direction: row;
        align-items: center;
        gap: 4px;
        border: 0;
        border-top: 1px solid var(--line);
        padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
      }
      .brand {
        display: none;
      }
      nav {
        flex-direction: row;
      }
      nav a {
        flex: 1;
        flex-direction: column;
        justify-content: center;
        gap: 2px;
        min-height: 52px;
        padding: 0;
        font-size: 11px;
        color: var(--muted);
      }
      nav a.active {
        background: var(--soft);
        color: var(--text);
      }
      main {
        min-height: 0;
        padding: 0 16px 20px;
      }
    }
  `,
})
export class Shell {
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly theme = inject(Theme);
  protected readonly menu = computed(() => {
    const role = this.session.role();
    return role ? MENUS[role] : [];
  });
  protected readonly roleName = computed(() =>
    this.session.role() === 'owner' ? 'Chủ lớp' : 'Giáo viên',
  );

  protected leave(): void {
    this.session.leave();
    this.router.navigateByUrl('/login');
  }
}
