// Bảng màu lấy nguyên từ bản thiết kế.
export interface Palette {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  line: string;
  pri: string;
  onPri: string;
  soft: string;
  accent: string;
  onAccent: string;
  hero: string;
  onHero: string;
}
export type ThemeId = 'ngoc' | 'bien' | 'demvang' | 'sacmau' | 'anhdao' | 'hoanghon' | 'voli';
export interface ThemeDef {
  id: ThemeId;
  name: string;
  pro: boolean;
  font: string;
  head: string;
  r: number;
  rb: number;
  grid?: boolean;
  light: Palette;
  dark: Palette;
}

const P_ = (
  bg: string,
  surface: string,
  text: string,
  muted: string,
  line: string,
  pri: string,
  onPri: string,
  soft: string,
  accent: string,
  onAccent: string,
  hero: string,
  onHero: string,
): Palette => ({
  bg,
  surface,
  text,
  muted,
  line,
  pri,
  onPri,
  soft,
  accent,
  onAccent,
  hero,
  onHero,
});

export const THEMES: readonly ThemeDef[] = [
  {
    id: 'ngoc',
    name: 'Ngọc',
    pro: false,
    font: 'Manrope',
    head: 'Manrope',
    r: 22,
    rb: 14,
    light: P_(
      '#F1F5F4',
      '#FFFFFF',
      '#10231F',
      '#4F655F',
      '#DCE7E4',
      '#0B5D4E',
      '#FFFFFF',
      '#E3F0EC',
      '#C6F36B',
      '#10231F',
      '#0B5D4E',
      '#FFFFFF',
    ),
    dark: P_(
      '#0C1513',
      '#15231F',
      '#EAF5F1',
      '#9DB8B0',
      '#27413A',
      '#4FD1B0',
      '#06221C',
      '#20362F',
      '#C6F36B',
      '#10231F',
      '#17483C',
      '#FFFFFF',
    ),
  },
  {
    id: 'bien',
    name: 'Biển',
    pro: false,
    font: 'Be Vietnam Pro',
    head: 'Be Vietnam Pro',
    r: 14,
    rb: 10,
    light: P_(
      '#F2F6FC',
      '#FFFFFF',
      '#0E1B30',
      '#4C5D78',
      '#DCE5F3',
      '#1259C3',
      '#FFFFFF',
      '#E4EEFC',
      '#FFD54A',
      '#0E1B30',
      '#1259C3',
      '#FFFFFF',
    ),
    dark: P_(
      '#0B1220',
      '#141E31',
      '#EAF1FF',
      '#9FB0CC',
      '#273654',
      '#7CB0FF',
      '#06152E',
      '#1F2D49',
      '#FFD54A',
      '#0E1B30',
      '#173A70',
      '#FFFFFF',
    ),
  },
  {
    id: 'demvang',
    name: 'Đêm vàng',
    pro: true,
    font: 'Lexend',
    head: 'Lexend',
    r: 20,
    rb: 24,
    light: P_(
      '#F5F6FA',
      '#FFFFFF',
      '#101A33',
      '#525D80',
      '#E0E3EF',
      '#101A33',
      '#FFFFFF',
      '#E9EBF5',
      '#FFB547',
      '#101A33',
      'linear-gradient(135deg, #101A33, #2A3A6B)',
      '#FFFFFF',
    ),
    dark: P_(
      '#101A33',
      '#1A2749',
      '#F4F6FF',
      '#A4B0D4',
      '#2E3D6B',
      '#FFB547',
      '#101A33',
      '#27365F',
      '#4ADE9F',
      '#08261A',
      'linear-gradient(135deg, #2A3C70, #1A2749)',
      '#FFFFFF',
    ),
  },
  {
    id: 'sacmau',
    name: 'Sắc màu',
    pro: true,
    font: 'Be Vietnam Pro',
    head: 'Baloo 2',
    r: 28,
    rb: 24,
    light: P_(
      '#FFFFFF',
      '#F3F5FF',
      '#14163A',
      '#52567A',
      '#E1E5FF',
      '#2447F9',
      '#FFFFFF',
      '#E3E8FF',
      '#FFD02B',
      '#14163A',
      '#2447F9',
      '#FFFFFF',
    ),
    dark: P_(
      '#0E1030',
      '#1A1D47',
      '#F1F2FF',
      '#ADB1E0',
      '#30356E',
      '#9DAEFF',
      '#0E1030',
      '#282C62',
      '#FFD02B',
      '#14163A',
      '#2C3FD0',
      '#FFFFFF',
    ),
  },
  {
    id: 'anhdao',
    name: 'Anh đào',
    pro: true,
    font: 'Be Vietnam Pro',
    head: 'Baloo 2',
    r: 26,
    rb: 22,
    light: P_(
      '#FFF5F8',
      '#FFFFFF',
      '#3A1024',
      '#7A4A60',
      '#F6D9E4',
      '#B4235A',
      '#FFFFFF',
      '#FCE4EC',
      '#FFD0DF',
      '#5C0E2E',
      'linear-gradient(135deg, #B4235A, #7B2A8C)',
      '#FFFFFF',
    ),
    dark: P_(
      '#1A0C14',
      '#2A1521',
      '#FFEAF2',
      '#D6A9BC',
      '#4A2537',
      '#FF8FB4',
      '#3A0A1E',
      '#3D1D30',
      '#FFC2D6',
      '#4A0A25',
      'linear-gradient(135deg, #8E1C47, #5B1F68)',
      '#FFFFFF',
    ),
  },
  {
    id: 'hoanghon',
    name: 'Hoàng hôn',
    pro: true,
    font: 'Manrope',
    head: 'Manrope',
    r: 24,
    rb: 16,
    light: P_(
      '#FAF7FF',
      '#FFFFFF',
      '#24123F',
      '#65527F',
      '#EADFFA',
      '#6D28D9',
      '#FFFFFF',
      '#EFE6FD',
      '#FFB27A',
      '#24123F',
      'linear-gradient(135deg, #C2410C, #BE185D 55%, #6D28D9)',
      '#FFFFFF',
    ),
    dark: P_(
      '#140B26',
      '#21143A',
      '#F4ECFF',
      '#BBA9DA',
      '#3B2861',
      '#C4A1FF',
      '#1B0B36',
      '#322154',
      '#FFB27A',
      '#24123F',
      'linear-gradient(135deg, #9A340A, #95134A 55%, #521FA6)',
      '#FFFFFF',
    ),
  },
  {
    id: 'voli',
    name: 'Vở ô li',
    pro: true,
    font: 'Be Vietnam Pro',
    head: 'Be Vietnam Pro',
    r: 14,
    rb: 12,
    grid: true,
    light: P_(
      '#FDFDFF',
      '#FFFFFF',
      '#1F1646',
      '#55507A',
      '#CBD3EE',
      '#33208A',
      '#FFFFFF',
      '#ECE9FD',
      '#FFD23F',
      '#1F1646',
      '#33208A',
      '#FFFFFF',
    ),
    dark: P_(
      '#14291F',
      '#1E3A2D',
      '#F3F7F2',
      '#B4CBBF',
      '#3A5A4A',
      '#FFE27A',
      '#14291F',
      '#2B4B3C',
      '#FFB3A7',
      '#3A100A',
      '#264A39',
      '#FFFFFF',
    ),
  },
];

export const COLORS: readonly { light: string | null; dark: string | null; name: string }[] = [
  { light: null, dark: null, name: 'Theo theme' },
  { light: '#0F6B47', dark: '#62D9A6', name: 'Xanh lá' },
  { light: '#1259C3', dark: '#83B4FF', name: 'Xanh dương' },
  { light: '#6D28D9', dark: '#C4A1FF', name: 'Tím' },
  { light: '#B4235A', dark: '#FF8FB4', name: 'Hồng' },
  { light: '#B4470B', dark: '#FFB27A', name: 'Cam' },
];
export const FONTS: readonly { id: string | null; name: string }[] = [
  { id: null, name: 'Theo theme' },
  { id: 'Manrope', name: 'Manrope' },
  { id: 'Lexend', name: 'Lexend' },
  { id: 'Be Vietnam Pro', name: 'Be Vietnam' },
  { id: 'Baloo 2', name: 'Baloo' },
];
export const CORNERS: readonly { id: 'square' | 'round' | null; name: string }[] = [
  { id: null, name: 'Theo theme' },
  { id: 'square', name: 'Vuông' },
  { id: 'round', name: 'Tròn' },
];

/** Biến CSS của một theme, dùng cho cả trang lẫn khung xem trước. */
export function themeVars(
  def: ThemeDef,
  dark: boolean,
  custom: { color?: string | null; corner?: 'square' | 'round' | null; font?: string | null } = {},
): Record<string, string> {
  const c = { ...def[dark ? 'dark' : 'light'] };
  const color = COLORS.find((x) => x.light && x.light === custom.color);
  if (color?.light && color.dark) {
    c.pri = dark ? color.dark : color.light;
    c.onPri = dark ? '#0B0F1A' : '#FFFFFF';
    c.hero = color.light;
    c.onHero = '#FFFFFF';
  }
  const r = custom.corner === 'square' ? 4 : custom.corner === 'round' ? 28 : def.r;
  const rb = custom.corner === 'square' ? 4 : custom.corner === 'round' ? 24 : def.rb;
  const family = (name: string) => `'${name}', sans-serif`;
  return {
    '--bg': c.bg,
    '--surface': c.surface,
    '--text': c.text,
    '--muted': c.muted,
    '--line': c.line,
    '--pri': c.pri,
    '--on-pri': c.onPri,
    '--soft': c.soft,
    '--accent': c.accent,
    '--on-accent': c.onAccent,
    '--hero': c.hero,
    '--on-hero': c.onHero,
    '--r': r + 'px',
    '--rb': rb + 'px',
    '--font': family(custom.font ?? def.font),
    '--head': family(custom.font ?? def.head),
  };
}
