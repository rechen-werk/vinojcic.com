import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { User } from '../../model/User';
import { UserService } from '../../services/auth-service/user.service';

import { HeaderComponent } from './header.component';

const testUser: User = {
  name: 'Test User',
  username: 'test',
  email: 'test@example.com',
  roles: ['USER'],
  language: 'EN',
  theme: 'DARK',
  uuid: 'test-id',
};

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let overlay: HTMLElement;
  let logout: ReturnType<typeof vi.fn>;
  let setLang: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    await page.viewport(1024, 768);
    logout = vi.fn();
    setLang = vi.fn();
    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        provideTranslateService(),
        {
          provide: UserService,
          useValue: {
            user$: of(null),
            loggedOutLanguage$: of('EN'),
            image$: of(null),
            setLang,
            logout,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
    fixture.detectChanges();
  });

  it('selects a language by keyboard and restores focus when the menu closes', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const trigger = host.querySelector<HTMLButtonElement>('.language-button')!;
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');

    const languages = overlay.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]');
    expect(languages).toHaveLength(3);
    expect(languages[0].getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(languages[0]);

    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(setLang).toHaveBeenCalledWith('DE');
    expect(overlay.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);

    fixture.componentInstance.loggedOutLanguage = 'DE';
    fixture.detectChanges();
    await userEvent.keyboard('{Enter}');
    expect(overlay.querySelector('[aria-checked="true"]')?.textContent?.trim()).toBe('Deutsch');
    await userEvent.keyboard('{Escape}');
    expect(overlay.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('shows account details and keeps the settings and logout actions wired', async () => {
    // Vitest renders in an iframe, where the header skips its top-level user subscriptions.
    fixture.componentInstance.currentUser = testUser;
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('nav a[href="/dashboard"]')).not.toBeNull();
    const trigger = host.querySelector<HTMLButtonElement>('#header-account-trigger')!;
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    expect(overlay.querySelector('.user-info')?.textContent).toContain('test@example.com');
    expect(overlay.querySelector('[role="menu"]')?.textContent).not.toContain('base.language');
    expect(trigger.textContent?.trim()).toBe('');

    await userEvent.keyboard('{Enter}');
    expect(navigate).toHaveBeenCalledWith('/settings');
    expect(overlay.querySelector('[role="menu"]')).toBeNull();

    await userEvent.keyboard('{ArrowUp}{Enter}');
    expect(logout).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('switches to a mobile drawer with focus restoration and closes it on desktop', async () => {
    fixture.autoDetectChanges();
    await page.viewport(390, 844);
    const menuButton = page.getByRole('button', { name: 'header.open-navigation' });
    await expect.element(menuButton).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'base.language' })).not.toBeInTheDocument();
    expect(page.getByRole('button', { name: 'header.home' }).element().textContent?.trim()).toBe('');
    const trigger = menuButton.element();
    (trigger as HTMLButtonElement).focus();
    await userEvent.keyboard('{Enter}');

    const drawer = page.getByRole('dialog', { name: 'vinojcic.com' });
    await expect.element(drawer.getByRole('link', { name: 'header.dashboard' })).toHaveAttribute('href', '/login');
    await expect.element(drawer.getByRole('link', { name: 'header.contact' })).toBeVisible();
    expect(document.activeElement).toBe(drawer.getByRole('button', { name: 'base.close' }).element());

    const language = drawer.getByRole('button', { name: 'base.language' });
    await language.click();
    await expect.element(drawer.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
    await drawer.getByRole('button', { name: 'Deutsch' }).click();
    expect(setLang).toHaveBeenCalledWith('DE');
    expect(document.activeElement).toBe(language.element());

    await userEvent.keyboard('{Escape}');
    await expect.element(drawer).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);

    await userEvent.keyboard('{Enter}');
    await expect.element(drawer).toBeVisible();
    await page.viewport(1024, 768);
    await expect.element(drawer).not.toBeInTheDocument();
    await expect.element(menuButton).not.toBeInTheDocument();
    await expect.element(page.getByRole('link', { name: 'header.contact' })).toBeVisible();
  });

  it('moves settings and logout into the mobile drawer for signed-in users', async () => {
    fixture.componentInstance.currentUser = testUser;
    fixture.autoDetectChanges();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    await page.viewport(390, 844);

    const menuButton = page.getByRole('button', { name: 'header.open-navigation' });
    await menuButton.click();
    expect(fixture.nativeElement.querySelector('.profile-picture')).toBeNull();

    const drawer = page.getByRole('dialog', { name: 'vinojcic.com' });
    await expect.element(drawer.getByRole('link', { name: 'header.dashboard' })).toHaveAttribute('href', '/dashboard');
    await expect.element(drawer.getByRole('button', { name: 'base.language' })).not.toBeInTheDocument();
    const settings = drawer.getByRole('link', { name: 'header.userSettings' });
    await settings.click();
    await expect.element(drawer).not.toBeInTheDocument();
    expect(navigate.mock.calls[0]?.[0].toString()).toBe('/settings');

    await menuButton.click();
    await drawer.getByRole('button', { name: 'header.logout' }).click();
    await expect.element(drawer).not.toBeInTheDocument();
    expect(logout).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/');
  });
});
