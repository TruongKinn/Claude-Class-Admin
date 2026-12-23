import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';
import { readStorage, writeStorage } from './storage';

export const THEMES = [
  { id: 'ngoc', name: 'Ngọc' },
  { id: 'bien', name: 'Biển' },
] as const;
export const MODES = [
  { id: 'light', name: 'Sáng' },
  { id: 'dark', name: 'Tối' },
  { id: 'auto', name: 'Theo máy' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];
export type ModeId = (typeof MODES)[number]['id'];

interface Appearance {
  theme: ThemeId;
  mode: ModeId;
  largeText: boolean;
}

const KEY = 'class-admin.appearance';

@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);
  private readonly _appearance = signal(parse(readStorage(KEY)));

  readonly appearance = this._appearance.asReadonly();
  readonly dark = computed(() => {
    const { mode } = this._appearance();
    return mode === 'dark' || (mode === 'auto' && this.systemDark());
  });

  constructor() {
    this.media?.addEventListener('change', (e) => this.systemDark.set(e.matches));
    effect(() => {
      const value = this._appearance();
      this.root.dataset['theme'] = value.theme;
      this.root.dataset['mode'] = this.dark() ? 'dark' : 'light';
      writeStorage(KEY, JSON.stringify(value));
    });
  }

  update(change: Partial<Appearance>): void {
    this._appearance.update((value) => ({ ...value, ...change }));
  }

  toggleMode(): void {
    this.update({ mode: this.dark() ? 'light' : 'dark' });
  }
}

function parse(raw: string | null): Appearance {
  let saved: Partial<Appearance> | null = null;
  try {
    saved = JSON.parse(raw ?? 'null');
  } catch {
    // Dữ liệu hỏng thì dùng mặc định.
  }
  return {
    theme: THEMES.find((t) => t.id === saved?.theme)?.id ?? 'ngoc',
    mode: MODES.find((m) => m.id === saved?.mode)?.id ?? 'light',
    largeText: saved?.largeText === true,
  };
}
