import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { TimeEntry } from '../../../../model/TimeEntry';

import { TimelineEntry } from './timeline-entry';

describe('TimelineEntry', () => {
  let component: TimelineEntry;
  let fixture: ComponentFixture<TimelineEntry>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TimelineEntry],
      providers: [provideTranslateService()],
    }).compileComponents();

    fixture = TestBed.createComponent(TimelineEntry);
    const entry: TimeEntry = { titleKey: 'entry.title', subtitleKey: 'entry.subtitle', textKey: 'entry.text' };
    fixture.componentRef.setInput('entry', entry);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
