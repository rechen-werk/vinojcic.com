import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { UserService } from '../services/auth-service/user.service';
import { routes } from './app.routes';

@Component({ template: '' })
class TestPage {}

describe('Login routing', () => {
  const loadLogin = vi.fn(async () => TestPage);

  async function openLogin(session: Observable<boolean>) {
    loadLogin.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          routes.map((route) => {
            if (route.path === 'login') return { ...route, loadComponent: loadLogin };
            if (route.path === 'dashboard') return { ...route, loadComponent: async () => TestPage };
            return route;
          }),
        ),
        { provide: UserService, useValue: { isUserRegistered: () => session } },
      ],
    });

    await RouterTestingHarness.create('/login');
    return TestBed.inject(Router).url;
  }

  it('redirects an authenticated user before loading the login component', async () => {
    expect(await openLogin(of(true))).toBe('/dashboard');
    expect(loadLogin).not.toHaveBeenCalled();
  });

  it('opens the login page for guests', async () => {
    expect(await openLogin(of(false))).toBe('/login');
    expect(loadLogin).toHaveBeenCalledOnce();
  });

  it('keeps login available when the session check fails', async () => {
    expect(await openLogin(throwError(() => new Error('Session check failed')))).toBe('/login');
    expect(loadLogin).toHaveBeenCalledOnce();
  });
});
