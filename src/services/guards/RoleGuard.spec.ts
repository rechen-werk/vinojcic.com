import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, UrlTree } from '@angular/router';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from '../auth-service/user.service';
import { RoleGuard } from './RoleGuard';

describe('RoleGuard', () => {
  const route = new ActivatedRouteSnapshot();
  route.data = { roles: ['ROLE_ADMIN', 'ROLE_EDITOR'] };
  const getRoles = vi.fn<UserService['getRoles']>();
  let guard: RoleGuard;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: UserService, useValue: { getRoles } }],
    });
    guard = TestBed.inject(RoleGuard);
    router = TestBed.inject(Router);
  });

  it.each([['ROLE_EDITOR'], ['ROLE_ADMIN', 'ROLE_EDITOR']].map((roles) => ({ roles })))(
    'allows navigation with $roles',
    async ({ roles }) => {
      getRoles.mockReturnValue(of(roles));
      const navigate = vi.spyOn(router, 'navigate');

      expect(await firstValueFrom(guard.canActivate(route))).toBe(true);
      expect(navigate).not.toHaveBeenCalled();
    },
  );

  it('redirects to the dashboard when no role matches', async () => {
    getRoles.mockReturnValue(of(['ROLE_USER']));

    const result = await firstValueFrom(guard.canActivate(route));
    expect(result).toBeInstanceOf(UrlTree);
    expect(result.toString()).toBe('/dashboard');
  });

  it('redirects to login when the role lookup fails', async () => {
    getRoles.mockReturnValue(throwError(() => new Error('Network unavailable')));

    const result = await firstValueFrom(guard.canActivate(route));
    expect(result).toBeInstanceOf(UrlTree);
    expect(result.toString()).toBe('/login');
  });
});
