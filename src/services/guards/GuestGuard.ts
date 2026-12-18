import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { UserService } from '../auth-service/user.service';

export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);

  return inject(UserService)
    .isUserRegistered()
    .pipe(
      map((registered) => (registered ? router.createUrlTree(['/dashboard']) : true)),
      catchError(() => of(true)),
    );
};
