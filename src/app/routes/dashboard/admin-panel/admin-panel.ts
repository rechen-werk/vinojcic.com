import { Component, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { FormsModule, NgForm } from '@angular/forms';
import { SubmitButton } from '../../../components/submit-button/submit-button';
import { finalize, firstValueFrom } from 'rxjs';
import { NotificationService } from '../../../components/notifications/NotificationService';
import { Role } from '../../../../model/Role';
import { OkStatusMessage } from '../../../../model/OkStatusMessage';
import { NgClass } from '@angular/common';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { DeveloperTodos } from './developer-todos';
import { AgentAccess } from './agent-access';

@Component({
  selector: 'app-admin-panel',
  imports: [FormsModule, SubmitButton, NgClass, TranslatePipe, DeveloperTodos, AgentAccess],
  templateUrl: './admin-panel.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './admin-panel.scss',
})
export class AdminPanel {
  users: { name: string; username: string; roles: string[] }[] = [];
  invitedUsers: { name: string; email: string }[] = [];
  roles: Role[] = [];
  newRoleName = '';
  protected readonly assigningRoles = new Set<string>();

  @ViewChild('inviteForm') private inviteForm!: NgForm;

  constructor(
    private http: HttpClient,
    private notification: NotificationService,
    private translate: TranslateService,
  ) {
    this.getUsers();
    this.getInvitedUsers();
    this.getRoles();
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
        this.http.post<OkStatusMessage>(
          `${environment.API_BASE_URL}/admin/users/add`,
          {
            name: this.inviteForm.value.name,
            email: this.inviteForm.value.email,
          },
          { withCredentials: true },
        ),
      );
      this.notification.success(res.message);
      this.inviteForm.resetForm();
      this.getInvitedUsers();
    } catch (err: any) {
      this.notification.error(err.error.message);
    }
  };

  createRoleAction = async (): Promise<void> => {
    if (!this.newRoleName.trim()) {
      this.notification.info('No role name provided.');
      return;
    }
    try {
      await firstValueFrom(
        this.http.post<OkStatusMessage>(`${environment.API_BASE_URL}/admin/roles/create`, this.newRoleName, {
          withCredentials: true,
        }),
      );
      this.newRoleName = '';
      this.getRoles();
    } catch (err: any) {
      this.notification.error(err.error.message);
    }
  };

  deleteRole(role: Role) {
    this.http
      .delete<OkStatusMessage>(`${environment.API_BASE_URL}/admin/roles/${role.name}`, { withCredentials: true })
      .subscribe({
        next: () => {
          this.getRoles();
          this.getUsers();
        },
        error: (err) => {
          this.notification.error(err.error.message);
        },
      });
  }

  deleteUser(event: Event, username: string) {
    event.preventDefault();
    event.stopPropagation();
    if (!confirm(`Delete user "${username}"?`)) return;

    this.http
      .delete<OkStatusMessage>(`${environment.API_BASE_URL}/admin/users/${username}`, { withCredentials: true })
      .subscribe({
        next: (res) => {
          this.notification.success(res.message);
          this.getUsers();
        },
        error: (err) => {
          this.notification.error(err.error.message);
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
        error: (error: HttpErrorResponse) => {
          this.notification.error(error.error?.message || this.translate.instant('admin-panel.assign-role-error'));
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
          this.notification.error(err.error.message);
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
