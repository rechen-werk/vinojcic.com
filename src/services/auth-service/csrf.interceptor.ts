import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, finalize, shareReplay, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';

const apiOrigin = new URL(environment.API_BASE_URL).origin;
const safeMethods = ['GET', 'HEAD', 'OPTIONS', 'TRACE'];

@Injectable({ providedIn: 'root' })
class CsrfTokenService {
  private readonly http = inject(HttpClient);
  private pendingToken?: Observable<{ token: string }>;

  fetchToken(): Observable<{ token: string }> {
    // Share an in-flight bootstrap so concurrent writes use the same newly issued cookie.
    return (this.pendingToken ??= this.http
      .get<{ token: string }>(`${environment.API_BASE_URL}/auth/csrf`, { withCredentials: true })
      .pipe(
        finalize(() => (this.pendingToken = undefined)),
        shareReplay(1),
      ));
  }
}

export const csrfInterceptor: HttpInterceptorFn = (request, next) => {
  if (
    !request.withCredentials ||
    safeMethods.includes(request.method) ||
    request.headers.get('Authorization')?.startsWith('Bearer ') ||
    new URL(request.url, inject(DOCUMENT).baseURI).origin !== apiOrigin
  ) {
    return next(request);
  }

  return inject(CsrfTokenService)
    .fetchToken()
    .pipe(switchMap(({ token }) => next(request.clone({ setHeaders: { 'X-XSRF-TOKEN': token } }))));
};
