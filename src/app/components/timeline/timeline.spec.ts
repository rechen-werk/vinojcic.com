import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { TimeEntry } from '../../../model/TimeEntry';
import { Timeline } from './timeline';

describe('Timeline', () => {
  it('keeps entries with the same title distinct when their order changes', async () => {
    await TestBed.configureTestingModule({
      imports: [Timeline],
      providers: [provideTranslateService()],
    }).compileComponents();

    const first: TimeEntry = { titleKey: 'Company', subtitleKey: 'Intern', textKey: 'entry.intern' };
    const second: TimeEntry = { titleKey: 'Company', subtitleKey: 'Developer', textKey: 'entry.developer' };
    const fixture = TestBed.createComponent(Timeline);
    const host: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('entries', [first, second]);
    fixture.detectChanges();
    const [intern, developer] = host.querySelectorAll('timeline-entry');

    fixture.componentRef.setInput('entries', [second, first]);
    fixture.detectChanges();

    expect(intern.textContent).toContain('Intern');
    expect(developer.textContent).toContain('Developer');
    expect([...host.querySelectorAll('timeline-entry')]).toEqual([developer, intern]);
  });
});
