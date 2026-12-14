import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import { userEvent } from 'vitest/browser';
import de from '../../../../assets/i18n/de.json';
import { environment } from '../../../../environments/environment';

import { AdminPanel } from './admin-panel';

describe('AdminPanel', () => {
  const user = { name: 'Example User', username: 'example', roles: [] as string[] };
  let component: AdminPanel;
  let fixture: ComponentFixture<AdminPanel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminPanel],
      providers: [provideHttpClientTesting(), provideRouter([]), provideTranslateService()],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminPanel);
    component = fixture.componentInstance;
    fixture.detectChanges();

    const http = TestBed.inject(HttpTestingController);
    for (const resource of ['users/list', 'users/list-invited', 'roles/list', 'developer-todos']) {
      const request = http.expectOne((req) => req.url === `${environment.API_BASE_URL}/admin/${resource}`);
      if (resource === 'users/list') {
        expect(request.request.params.get('page')).toBe('0');
        request.flush({ items: [user], total: 1 });
      } else if (resource === 'users/list-invited') {
        request.flush({ items: [], total: 0 });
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

  it('renders the user list labels and delete confirmation in the selected language', async () => {
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('de', de);
    await firstValueFrom(translate.use('de'));
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const panel = host.querySelector('#admin-users')!;
    expect(panel.textContent).toContain('Registrierte Benutzer');
    expect(panel.textContent).toContain('Eingeladene Benutzer');
    expect(panel.textContent).toContain('Seite 1 von 1 · 1 Treffer');
    expect(panel.textContent).not.toContain('admin-panel.');

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    try {
      panel.querySelector<HTMLButtonElement>('.user-summary button')!.click();
      expect(confirm).toHaveBeenCalledWith('Benutzer „example“ löschen?');
    } finally {
      confirm.mockRestore();
    }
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
    http
      .expectOne((req) => req.url === `${environment.API_BASE_URL}/admin/users/list`)
      .flush({ items: [{ ...user, roles: ['EDITOR'] }], total: 1 });
    fixture.detectChanges();

    const remove = host.querySelector<HTMLButtonElement>('.role-chip button')!;
    expect(remove.getAttribute('aria-label')).toBeTruthy();
    remove.focus();
    await userEvent.keyboard('{Enter}');
    const removal = http.expectOne(`${environment.API_BASE_URL}/admin/users/remove-role`);
    expect(removal.request.body).toEqual({ username: user.username, role: 'EDITOR' });
    removal.flush(null);
    http
      .expectOne((req) => req.url === `${environment.API_BASE_URL}/admin/users/list`)
      .flush({ items: [user], total: 1 });
  });
});
