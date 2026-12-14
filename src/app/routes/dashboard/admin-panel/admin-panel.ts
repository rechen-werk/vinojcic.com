import { BreakpointObserver } from '@angular/cdk/layout';
import { NgTemplateOutlet } from '@angular/common';
import { Component, ChangeDetectionStrategy, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { FormBuilder, FormsModule, NgForm, ReactiveFormsModule, Validators } from '@angular/forms';
import { SubmitButton } from '../../../components/submit-button/submit-button';
import { finalize, firstValueFrom, map, Subscription } from 'rxjs';
import { NotificationService } from '../../../components/notifications/NotificationService';
import { Role } from '../../../../model/Role';
import { ApiMessage } from '../../../../model/ApiMessage';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DeveloperTodos } from './developer-todos';
import { AdminThemes } from './admin-themes';
import { nonBlank } from '../../../forms/validators';

const NARROW_LAYOUT = '(max-width: 48rem)';

interface UserListPage<T> {
  items: T[];
  total: number;
}

class UserList<T> {
  readonly pageSize = 20;
  items: T[] = [];
  total = 0;
  page = 0;
  query = '';
  sort: 'ACCOUNT' | 'NAME' = 'ACCOUNT';
  appliedQuery = '';
  appliedSort: UserList<T>['sort'] = 'ACCOUNT';
  loading = false;
  request?: Subscription;

  constructor(readonly resource: string) {}

  get lastPage(): number {
    return Math.max(0, Math.ceil(this.total / this.pageSize) - 1);
  }
}

@Component({
  selector: 'app-admin-panel',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    NgTemplateOutlet,
    SubmitButton,
    TranslatePipe,
    DeveloperTodos,
    AdminThemes,
  ],
  templateUrl: './admin-panel.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./admin-panel.scss', './admin-overview.scss'],
})
export class AdminPanel {
  protected readonly users = new UserList<{ name: string; username: string; roles: string[] }>('list');
  protected readonly invitedUsers = new UserList<{ name: string; email: string }>('list-invited');
  private readonly destroyRef = inject(DestroyRef);
  private readonly forms = inject(FormBuilder).nonNullable;
  protected readonly inviteForm = this.forms.group({
    name: ['', [nonBlank, Validators.maxLength(255)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
  });
  protected readonly roleName = this.forms.control('', [nonBlank, Validators.maxLength(255)]);
  roles: Role[] = [];
  protected readonly assigningRoles = new Set<string>();
  protected readonly tabs = ['users', 'backlog', 'theming'] as const;
  protected activeTab: (typeof this.tabs)[number] = 'users';
  protected readonly horizontalTabs = toSignal(
    inject(BreakpointObserver)
      .observe(NARROW_LAYOUT)
      .pipe(map((state) => state.matches)),
    { requireSync: true },
  );

  constructor(
    private http: HttpClient,
    private notification: NotificationService,
    private translate: TranslateService,
  ) {
    this.getUsers();
    this.getInvitedUsers();
    this.getRoles();
  }

  protected navigateTabs(event: KeyboardEvent, tablist: HTMLElement): void {
    const index = this.tabs.indexOf(this.activeTab);
    const last = this.tabs.length - 1;
    let next: number;
    switch (event.key) {
      case this.horizontalTabs() ? 'ArrowRight' : 'ArrowDown':
        next = (index + 1) % this.tabs.length;
        break;
      case this.horizontalTabs() ? 'ArrowLeft' : 'ArrowUp':
        next = index === 0 ? last : index - 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.activeTab = this.tabs[next];
    tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  getUsers() {
    this.loadUserList(this.users, this.users.page);
  }

  getInvitedUsers() {
    this.loadUserList(this.invitedUsers, this.invitedUsers.page);
  }

  protected applyUserFilter<T>(list: UserList<T>) {
    list.appliedQuery = list.query.trim();
    list.appliedSort = list.sort;
    this.loadUserList(list, 0);
  }

  protected loadUserList<T>(list: UserList<T>, page: number) {
    list.request?.unsubscribe();
    list.loading = true;
    list.request = this.http
      .get<UserListPage<T>>(`${environment.API_BASE_URL}/admin/users/${list.resource}`, {
        withCredentials: true,
        params: { page, size: list.pageSize, query: list.appliedQuery, sort: list.appliedSort },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items, total }) => {
          list.total = total;
          if (page > list.lastPage) {
            this.loadUserList(list, list.lastPage);
            return;
          }
          list.page = page;
          list.items = items;
          list.loading = false;
        },
        error: (error) => {
          list.loading = false;
          this.notification.apiError(error);
        },
      });
  }

  getRoles() {
    this.http.get<Role[]>(`${environment.API_BASE_URL}/admin/roles/list`, { withCredentials: true }).subscribe({
      next: (res) => {
        this.roles = res;
      },
    });
  }

  inviteUserAction = async (): Promise<void> => {
    if (this.inviteForm.invalid) return;
    try {
      const res = await firstValueFrom(
        this.http.post<ApiMessage>(`${environment.API_BASE_URL}/admin/users/add`, this.inviteForm.getRawValue(), {
          withCredentials: true,
        }),
      );
      this.notification.apiSuccess(res);
      this.inviteForm.reset();
      this.getInvitedUsers();
    } catch (err) {
      this.notification.apiError(err);
    }
  };

  createRoleAction = async (): Promise<void> => {
    if (this.roleName.invalid) return;
    try {
      await firstValueFrom(
        this.http.post(`${environment.API_BASE_URL}/admin/roles/create`, this.roleName.value.trim(), {
          withCredentials: true,
        }),
      );
      this.roleName.reset();
      this.getRoles();
    } catch (err) {
      this.notification.apiError(err);
    }
  };

  deleteRole(role: Role) {
    this.http.delete(`${environment.API_BASE_URL}/admin/roles/${role.name}`, { withCredentials: true }).subscribe({
      next: () => {
        this.getRoles();
        this.getUsers();
      },
      error: (err) => {
        this.notification.apiError(err);
      },
    });
  }

  deleteUser(event: Event, username: string) {
    event.preventDefault();
    event.stopPropagation();
    if (!confirm(this.translate.instant('admin-panel.confirm-delete-user', { username }))) return;

    this.http
      .delete<ApiMessage>(`${environment.API_BASE_URL}/admin/users/${username}`, { withCredentials: true })
      .subscribe({
        next: (res) => {
          this.notification.apiSuccess(res);
          this.getUsers();
        },
        error: (err) => {
          this.notification.apiError(err);
        },
      });
  }

  assignRole(username: string, role: string, form?: NgForm) {
    if (!role || this.assigningRoles.has(username)) return;
    this.assigningRoles.add(username);
    this.http
      .post(`${environment.API_BASE_URL}/admin/users/assign-role`, { username, role }, { withCredentials: true })
      .pipe(finalize(() => this.assigningRoles.delete(username)))
      .subscribe({
        next: () => {
          form?.resetForm({ role: '' });
          this.getUsers();
        },
        error: (error) => {
          this.notification.apiError(error, 'admin-panel.assign-role-error');
        },
      });
  }

  removeRoleFromUser(username: string, role: string) {
    this.http
      .post(`${environment.API_BASE_URL}/admin/users/remove-role`, { username, role }, { withCredentials: true })
      .subscribe({
        next: () => {
          this.getUsers();
        },
        error: (err) => {
          this.notification.apiError(err);
        },
      });
  }

  dragRole(event: DragEvent, role: string) {
    event.dataTransfer?.setData('role', role);
  }

  allowDrop(event: DragEvent) {
    event.preventDefault();
  }

  dropRole(event: DragEvent, username: string) {
    event.preventDefault();

    const role = event.dataTransfer?.getData('role');
    if (!role) {
      return;
    }
    this.assignRole(username, role);
  }
}
