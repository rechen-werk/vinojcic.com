import type { ThemePalette } from './Theme';

export const themeColorGroups = {
  content: ['text-secondary', 'footer-text', 'highlight', 'on-accent'],
  surfaces: [
    'surface-hover',
    'border',
    'control-border',
    'site-chrome',
    'overlay-shadow',
    'scrollbar-thumb',
    'scrollbar-thumb-hover',
  ],
  'danger-actions': ['danger', 'danger-surface', 'danger-hover', 'danger-text'],
  notifications: ['notification-success', 'notification-error', 'notification-warning', 'notification-info'],
  avatars: ['avatar-placeholder', 'avatar-border'],
  panels: [
    'panel-surface',
    'panel-row',
    'panel-open',
    'panel-chip',
    'panel-divider',
    'panel-border',
    'panel-border-hover',
  ],
  roles: ['role-protected', 'role-deletable'],
} as const;

export type ThemeColor = (typeof themeColorGroups)[keyof typeof themeColorGroups][number];
export const themeColors = Object.values(themeColorGroups).flat();
export const primaryThemeColors = ['background', 'surface', 'text', 'accent'] as const;

export function defaultPalette(document: Document, base: ThemePalette['base'] = 'DARK'): ThemePalette {
  const style = document.defaultView?.getComputedStyle(document.documentElement);
  const color = (token: string) => style?.getPropertyValue(`--color-${base.toLowerCase()}-${token}`).trim() ?? '';
  return {
    base,
    background: color('background'),
    surface: color('surface'),
    text: color('text'),
    accent: color('accent'),
  };
}
