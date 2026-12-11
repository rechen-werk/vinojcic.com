import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { UserService } from '../../services/auth-service/user.service';

import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let overlay: HTMLElement;
  let logout: ReturnType<typeof vi.fn>;
  let setLang: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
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
    fixture.componentInstance.currentUser = {
      name: 'Test User',
      username: 'test',
      email: 'test@example.com',
      roles: ['USER'],
      language: 'EN',
      theme: 'DARK',
      uuid: 'test-id',
    };
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const trigger = host.querySelector<HTMLButtonElement>('#header-account-trigger')!;
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    expect(overlay.querySelector('.user-info')?.textContent).toContain('test@example.com');
    expect(overlay.querySelector('[aria-disabled="true"]')?.textContent?.trim()).toBe('base.language');

    await userEvent.keyboard('{Enter}');
    expect(navigate).toHaveBeenCalledWith('/settings');
    expect(overlay.querySelector('[role="menu"]')).toBeNull();

    await userEvent.keyboard('{ArrowUp}{Enter}');
    expect(logout).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/');
  });
});
