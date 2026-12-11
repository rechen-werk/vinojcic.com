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
    const widget: ApplicationWidget = { name: 'Example', path: '/example', frontend: '/example', icon: 'list' };
    fixture.componentRef.setInput('widget', widget);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.API_BASE_URL}${widget.path}/preview`)
      .flush('Preview');
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
