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
  const user = { name: 'Example User', account: 'example', invited: false, roles: [] as string[] };
  const invitation = { name: 'Example Invite', account: 'invite@example.com', invited: true, roles: [] as string[] };
  const usersUrl = `${environment.API_BASE_URL}/admin/users`;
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
    for (const resource of ['users', 'roles/list', 'developer-todos']) {
      const request = http.expectOne((req) => req.url === `${environment.API_BASE_URL}/admin/${resource}`);
      if (resource === 'users') {
        expect(request.request.params.get('page')).toBe('0');
        expect(request.request.params.get('scope')).toBe('ALL');
        request.flush({ items: [user], total: 1 });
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

  it('renders one mixed list and keeps the filters when paging', async () => {
    await fixture.whenStable();
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const form = host.querySelector<HTMLFormElement>('.user-filter')!;
    const search = form.querySelector<HTMLInputElement>('input[type="search"]')!;
    const sort = form.querySelector<HTMLSelectElement>('[formControlName="sort"]')!;
    const scope = form.querySelector<HTMLSelectElement>('[formControlName="scope"]')!;
    const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const http = TestBed.inject(HttpTestingController);
    const cards = () => [...host.querySelectorAll('#admin-users .list > .user-card')];

    await userEvent.fill(search, ' example ');
    await userEvent.selectOptions(sort, 'NAME');
    await userEvent.click(submit);

    const firstPage = http.expectOne((req) => req.url === usersUrl);
    expect(firstPage.request.params.get('query')).toBe('example');
    expect(firstPage.request.params.get('sort')).toBe('NAME');
    expect(firstPage.request.params.get('page')).toBe('0');
    expect(firstPage.request.params.get('scope')).toBe('ALL');
    firstPage.flush({ items: [invitation, user], total: 21 });
    fixture.detectChanges();

    expect(cards().map((card) => card.querySelector('h3')?.textContent)).toEqual([invitation.name, user.name]);
    expect(cards()[0].classList.contains('user-card--invited')).toBe(true);
    expect(cards()[0].querySelector('button')).toBeNull();
    expect(cards()[1].querySelector('.user-summary button')).not.toBeNull();

    await userEvent.click(host.querySelector<HTMLButtonElement>('.user-list-pagination button:last-child')!);
    const nextPage = http.expectOne((req) => req.url === usersUrl);
    expect(nextPage.request.params.get('page')).toBe('1');
    expect(nextPage.request.params.get('query')).toBe('example');
    expect(nextPage.request.params.get('sort')).toBe('NAME');
    expect(nextPage.request.params.get('scope')).toBe('ALL');
    nextPage.flush({ items: [user], total: 21 });

    for (const [selection, entry] of [
      ['INVITED', invitation],
      ['REGISTERED', user],
    ] as const) {
      await userEvent.selectOptions(scope, selection);
      await userEvent.click(submit);
      const request = http.expectOne((req) => req.url === usersUrl);
      expect(request.request.params.get('scope')).toBe(selection);
      expect(request.request.params.get('page')).toBe('0');
      request.flush({ items: [entry], total: 1 });
      fixture.detectChanges();
      expect(cards().map((card) => card.querySelector('h3')?.textContent)).toEqual([entry.name]);
    }
  });

  it('renders the user list labels and delete confirmation in the selected language', async () => {
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('de', de);
    await firstValueFrom(translate.use('de'));
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;
    const panel = host.querySelector('#admin-users')!;
    expect(panel.textContent).toContain('Benutzerstatus');
    expect(panel.textContent).toContain('Registriert');
    expect(panel.textContent).toContain('Eingeladen');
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
    expect(assign.request.body).toEqual({ username: user.account, role: 'EDITOR' });
    assign.flush(null);
    http.expectOne((req) => req.url === usersUrl).flush({ items: [{ ...user, roles: ['EDITOR'] }], total: 1 });
    fixture.detectChanges();

    const remove = host.querySelector<HTMLButtonElement>('.roles .chip button')!;
    expect(remove.getAttribute('aria-label')).toBeTruthy();
    remove.focus();
    await userEvent.keyboard('{Enter}');
    const removal = http.expectOne(`${environment.API_BASE_URL}/admin/users/remove-role`);
    expect(removal.request.body).toEqual({ username: user.account, role: 'EDITOR' });
    removal.flush(null);
    http.expectOne((req) => req.url === usersUrl).flush({ items: [user], total: 1 });
  });
});
