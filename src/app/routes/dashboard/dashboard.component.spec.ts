import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { environment } from '../../../environments/environment';

import { DashboardComponent } from './dashboard.component';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [provideHttpClientTesting(), provideRouter([]), provideTranslateService()],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    TestBed.inject(HttpTestingController).expectOne(`${environment.API_BASE_URL}/app/list`).flush([]);
    fixture.detectChanges();
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('labels the dashboard region without a visible page heading', () => {
    expect(component).toBeTruthy();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('main')?.getAttribute('aria-label')).toBe('header.dashboard');
    expect(host.querySelector('h1')).toBeNull();
  });

  it('offers a contact link when no apps are available', () => {
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('.empty-state a')?.getAttribute('href')).toBe('/contact');
    expect(host.querySelector('.widgets')).toBeNull();
  });
});
