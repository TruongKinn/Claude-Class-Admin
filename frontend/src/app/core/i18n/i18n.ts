import { Injectable, Pipe, PipeTransform, inject } from '@angular/core';
import { Theme } from '../theme';
import { EN_API } from './en-api';
import { EN_CENTER } from './en-center';
import { EN_DESIGN } from './en-design';
import { EN_FAMILY } from './en-family';
import { EN_LANDING } from './en-landing';
import { EN_OWNER } from './en-owner';
import { EN_SHELL } from './en-shell';
import { EN_TEACH } from './en-teach';

const EN: Record<string, string> = {
  ...EN_LANDING,
  ...EN_DESIGN,
  ...EN_SHELL,
  ...EN_OWNER,
  ...EN_CENTER,
  ...EN_TEACH,
  ...EN_FAMILY,
  ...EN_API,
};

export type Params = Record<string, string | number>;

/** Tiếng Việt là khóa; thiếu bản dịch thì giữ tiếng Việt. Chỗ trống viết dạng {ten}. */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly theme = inject(Theme);

  t(text: string, params?: Params): string {
    const out = this.theme.appearance().lang === 'en' ? (EN[text] ?? text) : text;
    if (!params) return out;
    return out.replace(/\{(\w+)\}/g, (all, key) => String(params[key] ?? all));
  }
}

// pure: false để đổi ngôn ngữ là cập nhật ngay.
@Pipe({ name: 't', pure: false })
export class TPipe implements PipeTransform {
  private readonly i18n = inject(I18n);

  transform(text: string, params?: Params): string {
    return this.i18n.t(text, params);
  }
}
