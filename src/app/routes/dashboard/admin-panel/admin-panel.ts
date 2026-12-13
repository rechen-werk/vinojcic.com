import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, ViewChild, ChangeDetectionStrategy, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { FormsModule, NgForm } from '@angular/forms';
import { SubmitButton } from '../../../components/submit-button/submit-button';
import { finalize, firstValueFrom, map } from 'rxjs';
import { NotificationService } from '../../../components/notifications/NotificationService';
import { Role } from '../../../../model/Role';
import { ApiMessage } from '../../../../model/ApiMessage';
import { TranslatePipe } from '@ngx-translate/core';
import { DeveloperTodos } from './developer-todos';
import { AdminThemes } from './admin-themes';

const NARROW_LAYOUT = '(max-width: 48rem)';

@Component({
  selector: 'app-admin-panel',
  imports: [FormsModule, SubmitButton, TranslatePipe, DeveloperTodos, AdminThemes],
  templateUrl: './admin-panel.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./admin-panel.scss', './admin-overview.scss'],
})
export class AdminPanel {
  users: { name: string; username: string; roles: string[] }[] = [];
  invitedUsers: { name: string; email: string }[] = [];
  roles: Role[] = [];
  newRoleName = '';
  protected readonly assigningRoles = new Set<string>();
  protected readonly tabs = ['users', 'backlog', 'theming'] as const;
  protected activeTab: (typeof this.tabs)[number] = 'users';
  protected readonly horizontalTabs = toSignal(
    inject(BreakpointObserver)
      .observe(NARROW_LAYOUT)
      .pipe(map((state) => state.matches)),
    { requireSync: true },
  );

  @ViewChild('inviteForm') private inviteForm!: NgForm;

  constructor(
    private http: HttpClient,
    private notification: NotificationService,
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
    this.http
      .get<{ name: string; username: string; roles: string[] }[]>(`${environment.API_BASE_URL}/admin/users/list`, {
        withCredentials: true,
      })
      .subscribe({
        next: (res) => {
          this.users = res;
        },
      });
  }

  getInvitedUsers() {
    this.http
      .get<{ name: string; email: string }[]>(`${environment.API_BASE_URL}/admin/users/list-invited`, {
        withCredentials: true,
      })
      .subscribe({
        next: (res) => {
          this.invitedUsers = res;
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
    try {
      const res = await firstValueFrom(
        this.http.post<ApiMessage>(
          `${environment.API_BASE_URL}/admin/users/add`,
          {
            name: this.inviteForm.value.name,
            email: this.inviteForm.value.email,
          },
          { withCredentials: true },
        ),
      );
      this.notification.apiSuccess(res);
      this.inviteForm.resetForm();
      this.getInvitedUsers();
    } catch (err) {
      this.notification.apiError(err);
    }
  };

  createRoleAction = async (): Promise<void> => {
    if (!this.newRoleName.trim()) {
      this.notification.info('No role name provided.');
      return;
    }
    try {
      await firstValueFrom(
        this.http.post(`${environment.API_BASE_URL}/admin/roles/create`, this.newRoleName, {
          withCredentials: true,
        }),
      );
      this.newRoleName = '';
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
    if (!confirm(`Delete user "${username}"?`)) return;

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
