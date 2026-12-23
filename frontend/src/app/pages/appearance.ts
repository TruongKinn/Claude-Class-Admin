import { Component, computed, inject } from '@angular/core';
import { Session, homeOf } from '../core/session';
import { MODES, THEMES, Theme } from '../core/theme';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-appearance',
  imports: [PageHeader],
  template: `
    <app-page-header
      heading="Giao diện"
      sub="Lựa chọn được nhớ trên thiết bị này"
      [back]="back()"
    />
    <div class="stack">
      <section>
        <h2 id="mode">Nền</h2>
        <div class="actions" role="group" aria-labelledby="mode">
          @for (m of modes; track m.id) {
            <button
              type="button"
              class="pill"
              [attr.aria-pressed]="theme.appearance().mode === m.id"
              (click)="theme.update({ mode: m.id })"
            >
              {{ m.name }}
            </button>
          }
        </div>
      </section>
      <section>
        <h2 id="size">Cỡ chữ</h2>
        <div class="actions" role="group" aria-labelledby="size">
          <button
            type="button"
            class="pill"
            [attr.aria-pressed]="!theme.appearance().largeText"
            (click)="theme.update({ largeText: false })"
          >
            Chữ chuẩn
          </button>
          <button
            type="button"
            class="pill"
            [attr.aria-pressed]="theme.appearance().largeText"
            (click)="theme.update({ largeText: true })"
          >
            Chữ lớn
          </button>
        </div>
      </section>
      <section>
        <h2 id="theme">Theme</h2>
        <div class="actions" role="group" aria-labelledby="theme">
          @for (t of themes; track t.id) {
            <button
              type="button"
              class="pill option"
              [attr.aria-pressed]="theme.appearance().theme === t.id"
              (click)="theme.update({ theme: t.id })"
            >
              <span
                class="preview"
                aria-hidden="true"
                [attr.data-theme]="t.id"
                [attr.data-mode]="theme.dark() ? 'dark' : 'light'"
              >
                <i></i><i></i><i></i>
              </span>
              {{ t.name }}
            </button>
          }
        </div>
      </section>
    </div>
  `,
  styles: `
    h2 {
      margin-bottom: 8px;
    }
    .option {
      width: 180px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      text-align: left;
    }
    .preview {
      width: 100%;
      height: 86px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      border-radius: 8px;
      background: var(--bg);
    }
    i {
      display: block;
      height: 8px;
      width: 80%;
      border-radius: 4px;
      background: var(--pri);
    }
    i:first-child {
      height: 38px;
      width: 100%;
      border-radius: 6px;
      background: var(--hero);
    }
    i:last-child {
      width: 55%;
      background: var(--accent);
    }
  `,
})
export class AppearancePage {
  private readonly session = inject(Session);
  protected readonly theme = inject(Theme);
  protected readonly themes = THEMES;
  protected readonly modes = MODES;
  protected readonly back = computed(() => homeOf(this.session.role() ?? 'owner'));
}
