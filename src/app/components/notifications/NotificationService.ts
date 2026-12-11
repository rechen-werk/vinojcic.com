import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { BehaviorSubject, forkJoin, map, of, switchMap } from 'rxjs';
import { ApiMessage } from '../../../model/ApiMessage';
import { NotificationItem } from './NotificationItem';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly translate = inject(TranslateService);
  private notificationsSubject = new BehaviorSubject<NotificationItem[]>([]);
  notifications$ = this.notificationsSubject.asObservable();
  private currentId = 0;
  private defaultDuration = 5000;

  success(message: string, duration = this.defaultDuration) {
    this.show(message, 'success', duration);
  }
  error(message: string, duration = this.defaultDuration) {
    this.show(message, 'error', duration);
  }
  warning(message: string, duration = this.defaultDuration) {
    this.show(message, 'warning', duration);
  }
  info(message: string, duration = this.defaultDuration) {
    this.show(message, 'info', duration);
  }

  apiSuccess(...messages: [ApiMessage, ...ApiMessage[]]) {
    forkJoin(messages.map((item) => this.apiText(item, 'api.SUCCESS'))).subscribe((messages) =>
      this.success(messages.join('\n')),
    );
  }

  apiError(error: unknown, fallbackKey = 'api.UNKNOWN_ERROR') {
    const body: ApiMessage | undefined = error instanceof HttpErrorResponse ? error.error : undefined;
    this.apiText(body, fallbackKey).subscribe((message) => this.error(message));
  }

  private apiText(message: ApiMessage | undefined, fallbackKey: string) {
    // Older API responses already contain a display message, but no interpolation parameters.
    if (message?.params === undefined && typeof message?.message === 'string' && message.message.trim()) {
      return of(message.message);
    }

    const key = message?.code ? `api.${message.code}` : fallbackKey;
    return this.translate.get(key, message?.params).pipe(
      switchMap((text) => {
        if (typeof text === 'string' && text !== key) return of(text);
        return this.translate.get(fallbackKey).pipe(map((fallback) => String(fallback)));
      }),
    );
  }

  private show(message: string, type: NotificationItem['type'], duration: number) {
    const notification: NotificationItem = {
      id: ++this.currentId,
      message,
      type,
    };

    const current = this.notificationsSubject.value;
    this.notificationsSubject.next([...current, notification]);
    setTimeout(() => {
      this.remove(notification.id);
    }, duration);
  }

  remove(id: number) {
    this.notificationsSubject.next(this.notificationsSubject.value.filter((n) => n.id !== id));
  }
}
