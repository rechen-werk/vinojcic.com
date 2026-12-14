import { ActivatedRouteSnapshot, CanActivate, Router, UrlTree } from '@angular/router';
import { UserService } from '../auth-service/user.service';
import { Injectable } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(
    private auth: UserService,
    private router: Router,
  ) {}

  canActivate(route: ActivatedRouteSnapshot): Observable<boolean | UrlTree> {
    const requiredRoles = route.data as { roles: string[] };
    return this.auth.getRoles().pipe(
      map((availableRoles) =>
        requiredRoles.roles.some((requiredRole) => availableRoles.includes(requiredRole))
          ? true
          : this.router.createUrlTree(['/dashboard']),
      ),
      catchError(() => of(this.router.createUrlTree(['/login']))),
    );
  }
}
