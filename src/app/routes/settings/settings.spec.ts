import { Component } from '@angular/core';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { BehaviorSubject, of } from 'rxjs';
import { User } from '../../../model/User';
import { AppearanceService } from '../../../services/appearance.service';
import { UserService } from '../../../services/auth-service/user.service';

import { Settings } from './settings';

@Component({ template: '' })
class OtherPage {}

describe('Settings', () => {
  it('renders the settings when a profile is available and keeps edits while it is collapsed', async () => {
    const user$ = new BehaviorSubject<User | null>(null);
    const user: User = {
      email: 'user@example.com',
      name: 'Example User',
      username: 'example',
      roles: [],
      language: 'EN',
      theme: 'DARK',
      uuid: 'example',
    };
    await TestBed.configureTestingModule({
      imports: [Settings],
      providers: [
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService(),
        { provide: UserService, useValue: { user$, image$: of(null) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(Settings);
    const host: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    expect(host.querySelector('#name')).toBeNull();

    user$.next(user);
    fixture.detectChanges();
    await fixture.whenStable();
    const profile = host.querySelector<HTMLDetailsElement>('#profile')!;
    const password = host.querySelector<HTMLDetailsElement>('#password')!;
    const name = profile.querySelector<HTMLInputElement>('#name')!;
    expect(profile.open).toBe(true);
    expect(password.open).toBe(false);
    expect(name.value).toBe(user.name);

    name.value = 'Draft name';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    profile.querySelector('summary')!.click();
    expect(profile.open).toBe(false);
    password.querySelector('summary')!.click();
    expect(password.open).toBe(true);
    profile.querySelector('summary')!.click();
    fixture.detectChanges();

    expect(profile.open).toBe(true);
    expect(password.open).toBe(true);
    expect(name.value).toBe('Draft name');

    user$.next(null);
    fixture.detectChanges();
    expect(host.querySelector('#name')).toBeNull();
  });

  it('unsubscribes from the profile and image on each navigation away', async () => {
    const user$ = new BehaviorSubject<User | null>(null);
    const image$ = new BehaviorSubject<string | null>(null);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', component: OtherPage },
          { path: 'settings', component: Settings },
        ]),
        provideTranslateService(),
        provideHttpClientTesting(),
        { provide: AppearanceService, useValue: {} },
        { provide: UserService, useValue: { user$, image$ } },
      ],
    });
    const router = await RouterTestingHarness.create();
    for (let visit = 0; visit < 2; visit++) {
      await router.navigateByUrl('/settings', Settings);
      expect(user$.observed).toBe(true);
      expect(image$.observed).toBe(true);

      await router.navigateByUrl('/', OtherPage);
      expect(user$.observed).toBe(false);
      expect(image$.observed).toBe(false);
    }
  });
});
