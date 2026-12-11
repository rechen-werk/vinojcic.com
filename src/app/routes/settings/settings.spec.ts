import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { BehaviorSubject, of } from 'rxjs';
import { User } from '../../../model/User';
import { UserService } from '../../../services/auth-service/user.service';

import { Settings } from './settings';

describe('Settings', () => {
  it('only renders the settings form while a profile is available', async () => {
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
      providers: [provideTranslateService(), { provide: UserService, useValue: { user$, image$: of(null) } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(Settings);
    const host: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    expect(host.querySelector('#name')).toBeNull();

    user$.next(user);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.querySelector<HTMLInputElement>('#name')?.value).toBe(user.name);

    user$.next(null);
    fixture.detectChanges();
    expect(host.querySelector('#name')).toBeNull();
  });
});
