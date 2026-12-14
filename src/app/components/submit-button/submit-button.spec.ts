import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { SubmitButton } from './submit-button';

@Component({
  imports: [SubmitButton],
  template: `<p>{{ unrelated() }}</p>
    <submit-button text="Save" [action]="action" />`,
})
class TestHost {
  unrelated = signal(0);
  action = vi.fn<() => Promise<void>>();
}

describe('SubmitButton', () => {
  let component: SubmitButton;
  let fixture: ComponentFixture<SubmitButton>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubmitButton, TestHost],
    }).compileComponents();

    fixture = TestBed.createComponent(SubmitButton);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('skips unrelated parent updates and renders the full asynchronous submit cycle', async () => {
    const host = TestBed.createComponent(TestHost);
    host.detectChanges();
    const submit = host.debugElement.query(By.directive(SubmitButton));
    const readDisabled = vi.fn(() => false);
    Object.defineProperty(submit.componentInstance, 'disabled', { get: readDisabled });

    host.componentInstance.unrelated.update((value) => value + 1);
    host.detectChanges();
    expect(readDisabled).not.toHaveBeenCalled();

    let finish!: () => void;
    host.componentInstance.action.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const run = vi.spyOn(submit.componentInstance as SubmitButton, 'run');
    const button: HTMLButtonElement = submit.nativeElement.querySelector('button');
    button.click();
    host.detectChanges();
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');

    finish();
    await run.mock.results[0].value;
    await host.whenStable();
    host.detectChanges();
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-busy')).toBeNull();
  });
});
