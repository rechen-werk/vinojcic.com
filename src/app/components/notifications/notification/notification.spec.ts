import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from '../NotificationService';

import { Notification } from './notification';

describe('Notification', () => {
  let component: Notification;
  let fixture: ComponentFixture<Notification>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Notification],
      providers: [provideTranslateService()],
    }).compileComponents();

    fixture = TestBed.createComponent(Notification);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('announces notifications, then dismisses them automatically or with the close button', async () => {
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', { base: { close: 'Close' } });
    await firstValueFrom(translate.use('en'));

    vi.useFakeTimers();
    try {
      const region = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[aria-live="polite"]')!;
      expect(region.textContent?.trim()).toBe('');

      const notifications = TestBed.inject(NotificationService);
      notifications.success('Saved');
      notifications.error('Could not upload the image');
      notifications.info('Dismiss this message');
      fixture.detectChanges();
      expect(region.textContent).toContain('Saved');
      expect(region.textContent).toContain('Could not upload the image');

      region.querySelector<HTMLButtonElement>('.info button[aria-label="Close"]')!.click();
      fixture.detectChanges();
      expect(region.textContent).not.toContain('Dismiss this message');
      expect(region.textContent).toContain('Could not upload the image');

      vi.advanceTimersByTime(5000);
      fixture.detectChanges();
      expect(region.textContent?.trim()).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });
});
