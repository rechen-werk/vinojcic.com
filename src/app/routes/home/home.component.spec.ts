import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { userEvent } from 'vitest/browser';

import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideRouter([]), provideTranslateService()],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('lets visitors open and close chapters independently using the keyboard', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const work = host.querySelector<HTMLDetailsElement>('#work')!;
    const education = host.querySelector<HTMLDetailsElement>('#education')!;
    const papers = host.querySelector<HTMLDetailsElement>('#papers')!;
    expect([work.open, education.open, papers.open]).toEqual([false, false, false]);

    work.querySelector('summary')!.focus();
    await userEvent.keyboard('{Enter}');
    expect(work.open).toBe(true);

    papers.querySelector('summary')!.focus();
    await userEvent.keyboard('{Space}');
    expect([work.open, education.open, papers.open]).toEqual([true, false, true]);

    await userEvent.keyboard('{Enter}');
    expect([work.open, education.open, papers.open]).toEqual([true, false, false]);
  });
});
