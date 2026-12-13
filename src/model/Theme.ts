import type { ThemeColor } from './ThemeColors';

export type Theme = 'LIGHT' | 'DARK' | 'SYSTEM' | 'CUSTOM';

export interface ThemePalette {
  base: 'LIGHT' | 'DARK';
  background: string;
  surface: string;
  text: string;
  accent: string;
  overrides?: Partial<Record<ThemeColor, string>>;
}

export interface PublishedTheme {
  id: number;
  name: string;
  palette: ThemePalette;
}

export interface ThemePreferences {
  mode: Theme;
  publishedId: number | null;
  custom: ThemePalette | null;
}

export interface ThemeCatalog {
  published: PublishedTheme[];
  preferences: ThemePreferences | null;
}

export function validThemeColor(value: string): boolean {
  return /^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(value);
}

export function paletteStyles(palette: ThemePalette): Record<string, string> {
  const styles: Record<string, string> = {
    '--color-background': palette.background,
    '--color-surface': palette.surface,
    '--color-text': palette.text,
    '--color-link': palette.accent,
    '--color-on-accent': accentText(palette.accent),
  };
  for (const [token, color] of Object.entries(palette.overrides ?? {})) {
    if (validThemeColor(color)) styles[`--color-${token}`] = color;
  }
  return styles;
}

function accentText(hex: string): string {
  const channels = [1, 3, 5].map((index) => {
    const value = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722 > 0.179 ? '#000' : '#fff';
}
