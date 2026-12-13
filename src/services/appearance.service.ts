import { HttpClient } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { catchError, distinctUntilChanged, firstValueFrom, of, startWith, switchMap } from 'rxjs';
import { environment } from '../environments/environment';
import { PublishedTheme, ThemeCatalog, ThemePreferences, paletteStyles } from '../model/Theme';
import { UserService } from './auth-service/user.service';

const EMPTY_CATALOG: ThemeCatalog = { published: [], preferences: null };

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

    let appliedProperties: string[] = [];
    effect(() => {
      const { preferences, published } = this.catalog();
      const mode = preferences?.mode ?? this.user()?.theme ?? 'SYSTEM';
      const palette = published.find((theme) => theme.id === preferences?.publishedId)?.palette;
      const base = palette?.base ?? (mode === 'CUSTOM' ? 'SYSTEM' : mode);
      const element = this.document.documentElement;
      element.dataset['theme'] = base === 'LIGHT' || (base === 'SYSTEM' && !dark()) ? 'light' : 'dark';
      element.toggleAttribute('data-custom-theme', !!palette);
      const styles = palette ? paletteStyles(palette) : {};
      for (const property of appliedProperties) {
        if (!(property in styles)) element.style.removeProperty(property);
      }
      for (const [property, value] of Object.entries(styles)) element.style.setProperty(property, value);
      appliedProperties = Object.keys(styles);
    });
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

  async deletePublished(id: number): Promise<void> {
    const username = this.user()?.username;
    await firstValueFrom(
      this.http.delete<void>(`${environment.API_BASE_URL}/admin/themes/${id}`, { withCredentials: true }),
    );
    if (username === this.user()?.username) {
      this.catalogState.update(({ published, preferences }) => ({
        published: published.filter((theme) => theme.id !== id),
        preferences:
          preferences?.publishedId === id ? { ...preferences, mode: 'SYSTEM', publishedId: null } : preferences,
      }));
    }
  }
}
