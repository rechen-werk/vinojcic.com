import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';

import { FooterComponent } from './footer.component';

describe('FooterComponent', () => {
  let component: FooterComponent;
  let fixture: ComponentFixture<FooterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FooterComponent],
      providers: [provideRouter([]), provideTranslateService()],
    }).compileComponents();

    fixture = TestBed.createComponent(FooterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('only shows professional, contact and legal links', () => {
    const host: HTMLElement = fixture.nativeElement;
    const links = Array.from(host.querySelectorAll('footer nav a'), (link) => link.getAttribute('href'));
    expect(links).toEqual([
      'https://github.com/rechen-werk',
      'https://www.linkedin.com/in/adrian-vinojcic/',
      'mailto:adrian.vinojcic@gmail.com',
      '/impressum',
    ]);
  });
});
