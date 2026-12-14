import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { environment } from '../../../environments/environment';
import { UserService } from '../../../services/auth-service/user.service';

import { ResetPassword } from './reset-password';

describe('ResetPassword', () => {
  let component: ResetPassword;
  let fixture: ComponentFixture<ResetPassword>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResetPassword],
      providers: [
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ uuid: 'reset' }) } } },
        { provide: UserService, useValue: { setLang: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ResetPassword);
    component = fixture.componentInstance;
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.API_BASE_URL}/auth/get-password-reset/reset`)
      .flush({ name: 'Example User', email: 'user@example.com', language: 'EN' });
    fixture.detectChanges();
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('associates the confirmation error with its input and only enables matching valid passwords', () => {
    const host: HTMLElement = fixture.nativeElement;
    const password = host.querySelector<HTMLInputElement>('#password')!;
    const confirmation = host.querySelector<HTMLInputElement>('#confirmPassword')!;
    const submit = host.querySelector<HTMLButtonElement>('submit-button button')!;
    const enter = (input: HTMLInputElement, value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
    };

    expect(submit.disabled).toBe(true);
    enter(password, 'new-password');
    enter(confirmation, 'does-not-match');
    expect(submit.disabled).toBe(true);
    expect(confirmation.getAttribute('aria-describedby')).toBe('password-mismatch');
    expect(host.querySelector('#password-mismatch')).not.toBeNull();

    enter(confirmation, 'new-password');
    expect(submit.disabled).toBe(false);
    expect(confirmation.hasAttribute('aria-describedby')).toBe(false);
  });
});
