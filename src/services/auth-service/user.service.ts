import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { User } from '../../model/User';
import { BehaviorSubject, catchError, firstValueFrom, of, tap } from 'rxjs';
import { NotificationService } from '../../app/components/notifications/NotificationService';
import { ApiMessage } from '../../model/ApiMessage';
import { TranslateService } from '@ngx-translate/core';
import { Language, parseLanguage } from '../../model/Language';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly userSubject = new BehaviorSubject<User | null>(null);
  readonly user$ = this.userSubject.asObservable();

  private readonly imageSubject = new BehaviorSubject<string | null>(null);
  readonly image$ = this.imageSubject.asObservable();

  private currentObjectUrl: string | null = null;
  private imageLoaded = false;
  private imageLoading = false;
  private imageGeneration = 0;

  private readonly loggedOutLanguageSubject = new BehaviorSubject<Language>('EN');
  readonly loggedOutLanguage$ = this.loggedOutLanguageSubject.asObservable();

  constructor(
    private http: HttpClient,
    private notification: NotificationService,
    private translate: TranslateService,
  ) {
    this.loggedOutLanguageSubject.next(
      parseLanguage(localStorage.getItem('lang')) ?? parseLanguage(this.translate.getBrowserLang()) ?? 'EN',
    );
    this.fetchUser();
    this.fetchImage();
  }

  setLang(value: string) {
    const language = parseLanguage(value);
    if (!language) return;

    const code = language.toLowerCase();
    this.translate.use(code);
    this.loggedOutLanguageSubject.next(language);
    localStorage.setItem('lang', code);
  }

  logout() {
    const clearSession = () => {
      this.userSubject.next(null);
      this.imageGeneration++;
      this.clearCachedImage();
    };
    this.http.post<string>(`${environment.API_BASE_URL}/auth/logout`, {}, { withCredentials: true }).subscribe({
      next: clearSession,
      error: clearSession,
    });
  }

  fetchUser() {
    this.http.get<User | null>(`${environment.API_BASE_URL}/auth/user`, { withCredentials: true }).subscribe({
      next: (user) => this.userSubject.next(user),
      error: () => this.userSubject.next(null),
    });
  }

  fetchImage() {
    if (this.imageLoaded || this.imageLoading) return;

    this.imageLoading = true;
    const generation = this.imageGeneration;

    this.http
      .get(`${environment.API_BASE_URL}/auth/image`, { withCredentials: true, responseType: 'blob' })
      .pipe(catchError(() => of(null)))
      .subscribe({
        next: (blob) => {
          if (generation !== this.imageGeneration) return;
          this.imageLoading = false;
          this.imageLoaded = true;

          if (!blob || blob.size === 0) {
            this.clearCachedImage();
            return;
          }
          this.setCachedImageFromBlob(blob);
        },
      });
  }

  refreshImage() {
    this.imageGeneration++;
    this.imageLoading = false;
    this.imageLoaded = false;
    this.fetchImage();
  }

  private setCachedImageFromBlob(blob: Blob) {
    if (this.currentObjectUrl) URL.revokeObjectURL(this.currentObjectUrl);
    this.currentObjectUrl = URL.createObjectURL(blob);
    this.imageSubject.next(this.currentObjectUrl);
  }

  private clearCachedImage() {
    if (this.currentObjectUrl) URL.revokeObjectURL(this.currentObjectUrl);
    this.currentObjectUrl = null;
    this.imageSubject.next(null);
    this.imageLoaded = false;
    this.imageLoading = false;
  }

  getRoles() {
    return this.http.get<string[]>(`${environment.API_BASE_URL}/auth/me`, { withCredentials: true });
  }

  isUserRegistered() {
    return this.http.get<boolean>(`${environment.API_BASE_URL}/auth/hi`, { withCredentials: true });
  }

  checkUUID(uuid: string, purpose: string) {
    return this.http
      .get<boolean>(`${environment.API_BASE_URL}/auth/check/${purpose}/${uuid}`, { withCredentials: true })
      .pipe(
        tap((valid) => {
          if (!valid) this.notification.error(this.translate.instant('base.invalid-url'));
        }),
      );
  }

  async updateUserSettings(user: User, updateImage: boolean, image: File | undefined) {
    try {
      const res1 = await firstValueFrom(
        this.http.post<ApiMessage>(`${environment.API_BASE_URL}/auth/update-settings`, user, {
          withCredentials: true,
        }),
      );
      const messages: [ApiMessage, ...ApiMessage[]] = [res1];
      if (updateImage) {
        if (image) {
          const form = new FormData();
          form.append('file', image);

          const message = await firstValueFrom(
            this.http.post<ApiMessage>(`${environment.API_BASE_URL}/auth/update-image`, form, {
              withCredentials: true,
            }),
          );
          messages.push(message);
        } else {
          const message = await firstValueFrom(
            this.http.delete<ApiMessage>(`${environment.API_BASE_URL}/auth/image`, { withCredentials: true }),
          );
          messages.push(message);
        }
        if (this.userSubject.value?.username === user.username) {
          this.imageGeneration++;
          this.imageLoading = false;
          if (image) this.setCachedImageFromBlob(image);
          else this.clearCachedImage();
          this.imageLoaded = true;
        }
      }
      this.notification.apiSuccess(...messages);
      this.fetchUser();
      return true;
    } catch (err) {
      this.notification.apiError(err);
      return false;
    }
  }

  async updatePassword(oldPassword: string, password: string) {
    try {
      const res = await firstValueFrom(
        this.http.post<ApiMessage>(
          `${environment.API_BASE_URL}/auth/update-password`,
          { oldPassword, password },
          { withCredentials: true },
        ),
      );
      this.notification.apiSuccess(res);
    } catch (err) {
      this.notification.apiError(err);
    }
  }
}
