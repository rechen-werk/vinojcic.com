import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, of } from 'rxjs';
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

  it('labels the password reset dialog, focuses the email field and restores focus on Escape', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const trigger = host.querySelector<HTMLButtonElement>('.forgot-password-trigger')!;
    trigger.click();
    await fixture.whenStable();

    const dialog = overlay.querySelector<HTMLElement>('[role="dialog"]')!;
    const title = dialog.querySelector('h2')!;
    const email = dialog.querySelector('input[type="email"]')!;
    expect(title.textContent?.trim()).toBe('Forgot password');
    expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
    expect(overlay.querySelector('button[aria-label="Close"]')).not.toBeNull();
    expect(document.activeElement).toBe(email);

    email.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    await fixture.whenStable();

    expect(overlay.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});
