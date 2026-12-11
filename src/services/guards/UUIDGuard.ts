import { ActivatedRouteSnapshot, CanActivate, Router } from '@angular/router';
import { UserService } from '../auth-service/user.service';
import { Injectable } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class UUIDGuard implements CanActivate {
  constructor(
    private auth: UserService,
    private router: Router,
  ) {}

  canActivate(route: ActivatedRouteSnapshot): Observable<boolean> {
    const purpose = route.url[0].path;
    const uuid = route.params['uuid'];
    return this.auth.checkUUID(uuid, purpose).pipe(
      map((valid) => {
        if (!valid) this.router.navigate(['']);

        return valid;
      }),
      catchError(() => {
        this.router.navigate(['']);
        return of(false);
      }),
    );
  }
}
