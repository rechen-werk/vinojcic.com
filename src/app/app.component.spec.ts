import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { UserService } from '../services/auth-service/user.service';
import { AppComponent } from './app.component';

@Component({ template: '' })
class TestPage {}

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([
          { path: '', component: TestPage },
          { path: 'full-page', component: TestPage, data: { hideFooter: true } },
        ]),
        provideTranslateService(),
        {
          provide: UserService,
          useValue: { user$: of(null), loggedOutLanguage$: of('EN') },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have the 'vinojcic-com' title`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('vinojcic-com');
  });

  it('should render the header, router outlet and footer', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-header')).not.toBeNull();
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
    expect(compiled.querySelector('app-footer')).not.toBeNull();
  });

  it('switches the footer using route data without remounting the header or outlet', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const header = host.querySelector('app-header');
    const outlet = host.querySelector('router-outlet');

    await router.navigateByUrl('/full-page?tab=settings#profile');
    fixture.detectChanges();
    expect(host.querySelector('app-footer')).toBeNull();
    expect(host.querySelector('app-header')).toBe(header);
    expect(host.querySelector('router-outlet')).toBe(outlet);

    await router.navigateByUrl('/');
    fixture.detectChanges();
    expect(host.querySelector('app-footer')).not.toBeNull();
  });
});
