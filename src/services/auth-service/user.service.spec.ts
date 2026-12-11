import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

import { UserService } from './user.service';

describe('UserService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting(), provideTranslateService()] });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.restoreAllMocks();
  });

  function createService() {
    const service = TestBed.inject(UserService);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(`${environment.API_BASE_URL}/auth/user`).flush(null);
    http.expectOne(`${environment.API_BASE_URL}/auth/image`).flush(new Blob());
    return service;
  }

  it('should be created', () => {
    expect(createService()).toBeTruthy();
  });

  it.each([
    { stored: null, browser: 'fr', expected: 'EN' },
    { stored: 'fr', browser: 'de', expected: 'DE' },
    { stored: 'hr', browser: 'de', expected: 'HR' },
  ])(
    'uses $expected with stored language $stored and browser language $browser',
    async ({ stored, browser, expected }) => {
      vi.spyOn(Storage.prototype, 'getItem').mockReturnValue(stored);
      vi.spyOn(TestBed.inject(TranslateService), 'getBrowserLang').mockReturnValue(browser);
      expect(await firstValueFrom(createService().loggedOutLanguage$)).toBe(expected);
    },
  );
});
