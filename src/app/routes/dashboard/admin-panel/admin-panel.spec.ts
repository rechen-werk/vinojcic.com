import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { userEvent } from 'vitest/browser';
import { environment } from '../../../../environments/environment';

import { AdminPanel } from './admin-panel';

describe('AdminPanel', () => {
  const user = { name: 'Example User', username: 'example', roles: [] as string[] };
  let component: AdminPanel;
  let fixture: ComponentFixture<AdminPanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminPanel],
      providers: [provideHttpClientTesting(), provideTranslateService()],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminPanel);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const http = TestBed.inject(HttpTestingController);
    for (const resource of [
      'users/list',
      'users/list-invited',
      'roles/list',
      'agents',
      'agents/proposals',
      'agents/audit',
      'developer-todos',
    ]) {
      const request = http.expectOne(`${environment.API_BASE_URL}/admin/${resource}`);
      if (resource === 'users/list') {
        request.flush([user]);
      } else if (resource === 'roles/list') {
        request.flush([{ name: 'EDITOR', deletable: true }]);
      } else {
        request.flush([]);
      }
    }
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('assigns and removes a role through form controls without dragging', async () => {
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const summary = host.querySelector<HTMLElement>('.user-card summary')!;
    const select = host.querySelector<HTMLSelectElement>('.user-card select')!;
    const submit = host.querySelector<HTMLButtonElement>('.user-card button[type="submit"]')!;
    const http = TestBed.inject(HttpTestingController);

    await fixture.whenStable();
    fixture.detectChanges();
    expect(submit.disabled).toBe(true);
    summary.focus();
    await userEvent.keyboard('{Enter}');
    expect(summary.parentElement?.hasAttribute('open')).toBe(true);
    await userEvent.selectOptions(select, 'EDITOR');
    fixture.detectChanges();
    expect(submit.disabled).toBe(false);
    submit.focus();
    await userEvent.keyboard('{Enter}');

    const assign = http.expectOne(`${environment.API_BASE_URL}/admin/users/assign-role`);
    expect(assign.request.body).toEqual({ username: user.username, role: 'EDITOR' });
    assign.flush(null);
    http.expectOne(`${environment.API_BASE_URL}/admin/users/list`).flush([{ ...user, roles: ['EDITOR'] }]);
    fixture.detectChanges();

    const remove = host.querySelector<HTMLButtonElement>('.role-chip button')!;
    expect(remove.getAttribute('aria-label')).toBeTruthy();
    remove.focus();
    await userEvent.keyboard('{Enter}');
    const removal = http.expectOne(`${environment.API_BASE_URL}/admin/users/remove-role`);
    expect(removal.request.body).toEqual({ username: user.username, role: 'EDITOR' });
    removal.flush(null);
    http.expectOne(`${environment.API_BASE_URL}/admin/users/list`).flush([user]);
  });
});
