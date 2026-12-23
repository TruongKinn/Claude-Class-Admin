import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';
import { readStorage, writeStorage } from './storage';
import { COLORS, CORNERS, FONTS, THEMES, ThemeId, ThemeDef, themeVars } from './themes';

export { COLORS, CORNERS, FONTS, THEMES, themeVars } from './themes';
export type { ThemeDef, ThemeId } from './themes';

export const MODES = [
  { id: 'light', name: 'Sáng' },
  { id: 'dark', name: 'Tối' },
  { id: 'auto', name: 'Theo máy' },
] as const;
export const BLOCKS = [
  { id: 'chart', name: 'Biểu đồ học phí' },
  { id: 'quick', name: 'Lối tắt' },
  { id: 'schedule', name: 'Lịch lớp' },
] as const;

export type ModeId = (typeof MODES)[number]['id'];
export type CornerId = 'square' | 'round' | null;

export interface Appearance {
  theme: ThemeId;
  mode: ModeId;
  largeText: boolean;
  lang: 'vi' | 'en';
  /** Màu chính tự chọn (mã màu nền sáng), null là theo theme. */
  color: string | null;
  corner: CornerId;
  font: string | null;
  chart: boolean;
  quick: boolean;
  schedule: boolean;
}

const KEY = 'class-admin.appearance';

@Injectable({ providedIn: 'root' })
export class Theme {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);
  private readonly _saved = signal(parse(readStorage(KEY)));
  private readonly _draft = signal<Partial<Appearance> | null>(null);

  /** Lựa chọn đã lưu. */
  readonly saved = this._saved.asReadonly();
  /** Đang xem thử (theme Pro chưa mua), null nếu không. */
  readonly draft = this._draft.asReadonly();
  /** Cái đang hiển thị: đã lưu + đang xem thử. */
  readonly appearance = computed<Appearance>(() => ({ ...this._saved(), ...this._draft() }));
  readonly dark = computed(() => {
    const { mode } = this.appearance();
    return mode === 'dark' || (mode === 'auto' && this.systemDark());
  });

  constructor() {
    this.media?.addEventListener('change', (e) => this.systemDark.set(e.matches));
    effect(() => {
      const value = this.appearance();
      const def = THEMES.find((t) => t.id === value.theme) ?? THEMES[0];
      this.root.dataset['theme'] = value.theme;
      this.root.dataset['mode'] = this.dark() ? 'dark' : 'light';
      this.root.dataset['grid'] = def.grid ? 'on' : 'off';
      this.root.lang = value.lang;
      for (const [name, v] of Object.entries(themeVars(def, this.dark(), value))) {
        this.root.style.setProperty(name, v);
      }
    });
    effect(() => writeStorage(KEY, JSON.stringify(this._saved())));
  }

  /** Lưu lựa chọn. Lựa chọn đang xem thử bị bỏ. */
  update(change: Partial<Appearance>): void {
    this._draft.set(null);
    this._saved.update((value) => ({ ...value, ...change }));
  }

  /** Xem thử mà không lưu. */
  preview(change: Partial<Appearance>): void {
    this._draft.update((value) => ({ ...value, ...change }));
  }

  /** Lưu lựa chọn miễn phí mà vẫn giữ các mục khác đang xem thử. */
  keep(change: Partial<Appearance>): void {
    const rest = { ...this._draft() };
    for (const key of Object.keys(change) as (keyof Appearance)[]) delete rest[key];
    this.update(change);
    if (Object.keys(rest).length) this.preview(rest);
  }

  cancelPreview(): void {
    this._draft.set(null);
  }

  toggleMode(): void {
    const mode = this.dark() ? 'light' : 'dark';
    if (this._draft()) this.preview({ mode });
    else this.update({ mode });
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
    lang: saved?.lang === 'en' ? 'en' : 'vi',
    color: COLORS.find((c) => c.light === saved?.color)?.light ?? null,
    corner: CORNERS.find((c) => c.id === saved?.corner)?.id ?? null,
    font: FONTS.find((f) => f.id === saved?.font)?.id ?? null,
    chart: saved?.chart !== false,
    quick: saved?.quick !== false,
    schedule: saved?.schedule !== false,
  };
}
