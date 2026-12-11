import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from './NotificationService';
import de from '../../../assets/i18n/de.json';
import hr from '../../../assets/i18n/hr.json';

describe('NotificationService API messages', () => {
  let notifications: NotificationService;
  let translate: TranslateService;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    notifications = TestBed.inject(NotificationService);
    translate = TestBed.inject(TranslateService);
    translate.setTranslation('de', de);
    translate.setTranslation('hr', hr);
    await firstValueFrom(translate.use('de'));
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('translates each response in the active language, with named parameters', async () => {
    notifications.apiSuccess(
      { code: 'SUCCESS_USER_DELETE', params: { username: 'testuser' } },
      { code: 'SUCCESS_UPDATE_IMAGE', params: {} },
    );
    expect(await firstValueFrom(notifications.notifications$)).toEqual([
      expect.objectContaining({
        type: 'success',
        message: 'Benutzer testuser erfolgreich gelöscht.\nProfilbild aktualisiert.',
      }),
    ]);

    await firstValueFrom(translate.use('hr'));
    notifications.apiError(new HttpErrorResponse({ status: 401, error: { code: 'INVALID_CREDENTIALS', params: {} } }));
    expect((await firstValueFrom(notifications.notifications$)).at(-1)?.message).toBe('Neispravni podaci za prijavu.');
  });

  it('falls back for legacy responses, unknown codes and network failures', async () => {
    notifications.apiError(
      new HttpErrorResponse({ status: 400, error: { code: 'ERROR_ROLE_EXISTS', message: 'Legacy message' } }),
    );
    notifications.apiError(new HttpErrorResponse({ status: 400, error: { code: 'UNRECOGNIZED', params: {} } }));
    notifications.apiError(new HttpErrorResponse({ status: 0 }));
    expect((await firstValueFrom(notifications.notifications$)).map(({ message }) => message)).toEqual([
      'Etwas ist schiefgelaufen.',
      'Etwas ist schiefgelaufen.',
      'Etwas ist schiefgelaufen.',
    ]);
  });
});
