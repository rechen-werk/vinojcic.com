import { HttpClient } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { catchError, distinctUntilChanged, firstValueFrom, of, startWith, switchMap } from 'rxjs';
import { environment } from '../environments/environment';
import { PublishedTheme, ThemeCatalog, ThemePalette, ThemePreferences } from '../model/Theme';
import { UserService } from './auth-service/user.service';

const EMPTY_CATALOG: ThemeCatalog = { published: [], preferences: null };
const PALETTE_PROPERTIES = [
  '--color-background',
  '--color-surface',
  '--color-text',
  '--color-link',
  '--color-on-accent',
];

@Injectable({ providedIn: 'root' })
export class AppearanceService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly userService = inject(UserService);
  private readonly user = toSignal(this.userService.user$, { initialValue: null });
  private readonly catalogState = signal(EMPTY_CATALOG);
  readonly catalog = this.catalogState.asReadonly();
  private readonly catalogReady = signal(false);
  readonly ready = this.catalogReady.asReadonly();

  constructor() {
    const system = this.document.defaultView?.matchMedia('(prefers-color-scheme: dark)');
    const dark = signal(system?.matches ?? true);
    const updateSystem = (event: MediaQueryListEvent) => dark.set(event.matches);
    system?.addEventListener('change', updateSystem);
    inject(DestroyRef).onDestroy(() => system?.removeEventListener('change', updateSystem));

    this.userService.user$
      .pipe(
        distinctUntilChanged((before, after) => before?.username === after?.username),
        switchMap((user) =>
          user
            ? this.http.get<ThemeCatalog>(`${environment.API_BASE_URL}/themes`, { withCredentials: true }).pipe(
                startWith(null),
                catchError(() => of(null)),
              )
            : of(null),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((catalog) => {
        this.catalogState.set(catalog ?? EMPTY_CATALOG);
        this.catalogReady.set(catalog !== null);
      });

    effect(() => {
      const { preferences, published } = this.catalog();
      const mode = preferences?.mode ?? this.user()?.theme ?? 'SYSTEM';
      const palette = published.find((theme) => theme.id === preferences?.publishedId)?.palette;
      const base = palette?.base ?? (mode === 'CUSTOM' ? 'SYSTEM' : mode);
      const element = this.document.documentElement;
      element.dataset['theme'] = base === 'LIGHT' || (base === 'SYSTEM' && !dark()) ? 'light' : 'dark';
      element.toggleAttribute('data-custom-theme', !!palette);
      if (palette) {
        const values = [palette.background, palette.surface, palette.text, palette.accent, accentText(palette.accent)];
        PALETTE_PROPERTIES.forEach((property, index) => element.style.setProperty(property, values[index]));
      } else {
        PALETTE_PROPERTIES.forEach((property) => element.style.removeProperty(property));
      }
    });
  }

  defaultPalette(): ThemePalette {
    const style = this.document.defaultView?.getComputedStyle(this.document.documentElement);
    return {
      base: 'DARK',
      background: style?.getPropertyValue('--color-dark-background').trim() ?? '',
      surface: style?.getPropertyValue('--color-dark-surface').trim() ?? '',
      text: style?.getPropertyValue('--color-dark-text').trim() ?? '',
      accent: style?.getPropertyValue('--color-dark-accent').trim() ?? '',
    };
  }

  async save(preferences: ThemePreferences): Promise<void> {
    const username = this.user()?.username;
    const saved = await firstValueFrom(
      this.http.put<ThemePreferences>(`${environment.API_BASE_URL}/themes/preferences`, preferences, {
        withCredentials: true,
      }),
    );
    if (username === this.user()?.username) this.catalogState.update((catalog) => ({ ...catalog, preferences: saved }));
  }

  async publish(theme: Omit<PublishedTheme, 'id'>): Promise<void> {
    const username = this.user()?.username;
    const published = await firstValueFrom(
      this.http.post<PublishedTheme>(`${environment.API_BASE_URL}/admin/themes`, theme, { withCredentials: true }),
    );
    if (username === this.user()?.username) {
      this.catalogState.update((catalog) => ({ ...catalog, published: [...catalog.published, published] }));
    }
  }
}

function accentText(hex: string): string {
  const channels = [1, 3, 5].map((index) => {
    const value = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722 > 0.179
    ? 'var(--color-on-bright-accent)'
    : 'var(--color-on-dark-accent)';
}
