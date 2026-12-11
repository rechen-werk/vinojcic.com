import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { User } from '../../../model/User';
import { UserService } from '../../../services/auth-service/user.service';

import { Settings } from './settings';

describe('Settings', () => {
  let component: Settings;
  let fixture: ComponentFixture<Settings>;

  beforeEach(async () => {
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
      providers: [provideTranslateService(), { provide: UserService, useValue: { user$: of(user), image$: of(null) } }],
    }).compileComponents();

    fixture = TestBed.createComponent(Settings);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
