import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { ApplicationWidget } from '../../../../model/ApplicationWidget';

import { Widget } from './widget';

describe('Widget', () => {
  let component: Widget;
  let fixture: ComponentFixture<Widget>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Widget],
      providers: [provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Widget);
    component = fixture.componentInstance;
    const widget: ApplicationWidget = {
      name: 'Example',
      path: '/example',
      frontend: '/example?period=week#overview',
      icon: 'list',
    };
    fixture.componentRef.setInput('widget', widget);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.API_BASE_URL}${widget.path}/preview`)
      .flush('Preview');
    fixture.detectChanges();
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders the preview and preserves the full destination on the app link', () => {
    const host: HTMLElement = fixture.nativeElement;
    const link = host.querySelector('a');
    expect(link?.getAttribute('href')).toBe('/example?period=week#overview');
    expect(link?.querySelector('.preview')?.textContent).toBe('Preview');
  });
});
