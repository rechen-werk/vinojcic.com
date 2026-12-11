import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, of } from 'rxjs';
import { userEvent } from 'vitest/browser';
import { UserService } from '../../../services/auth-service/user.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let overlay: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideTranslateService(),
        { provide: UserService, useValue: { isUserRegistered: () => of(false) } },
      ],
    }).compileComponents();
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', { 'forgot-password': { title: 'Forgot password' }, base: { close: 'Close' } });
    await firstValueFrom(translate.use('en'));

    fixture = TestBed.createComponent(LoginComponent);
    overlay = TestBed.inject(OverlayContainer).getContainerElement();
    fixture.detectChanges();
  });

  it('labels the password reset dialog, traps keyboard focus and restores it on Escape', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const trigger = host.querySelector<HTMLButtonElement>('.forgot-password-trigger')!;
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await fixture.whenStable();

    const dialog = overlay.querySelector<HTMLElement>('[role="dialog"]')!;
    const title = dialog.querySelector('h2')!;
    const email = dialog.querySelector('input[type="email"]')!;
    expect(title.textContent?.trim()).toBe('Forgot password');
    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
    const close = dialog.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!;
    const submit = dialog.querySelector<HTMLButtonElement>('submit-button button')!;
    expect(close).not.toBeNull();
    expect(submit).not.toBeNull();
    expect(document.activeElement).toBe(email);

    await userEvent.tab();
    expect(document.activeElement).toBe(submit);
    await userEvent.tab();
    expect(document.activeElement).toBe(close);
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(submit);

    await userEvent.keyboard('{Escape}');
    await fixture.whenStable();

    expect(overlay.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});
