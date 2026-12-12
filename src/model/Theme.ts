export type Theme = 'LIGHT' | 'DARK' | 'SYSTEM' | 'CUSTOM';

export interface ThemePalette {
  base: 'LIGHT' | 'DARK';
  background: string;
  surface: string;
  text: string;
  accent: string;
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
