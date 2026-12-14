import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../services/auth-service/user.service';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from '../../components/notifications/NotificationService';
import { ApiMessage } from '../../../model/ApiMessage';
import { TranslatePipe } from '@ngx-translate/core';
import { matchingPasswords, newPasswordValidators, nonBlank } from '../../forms/validators';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, SubmitButton, TranslatePipe],
  templateUrl: 'register.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: 'register.component.scss',
})
export class RegisterComponent {
  constructor(
    private readonly router: Router,
    private readonly http: HttpClient,
    private readonly route: ActivatedRoute,
    private readonly userService: UserService,
    private readonly notification: NotificationService,
  ) {
    this.uuid = this.route.snapshot.paramMap.get('uuid');
    this.getInvitation();
  }

  protected readonly registerForm = inject(FormBuilder).nonNullable.group(
    {
      username: ['', [nonBlank, Validators.maxLength(255)]],
      password: ['', newPasswordValidators],
      confirmPassword: ['', Validators.required],
    },
    { validators: matchingPasswords },
  );
  protected uuid: string | null = null;
  protected name: string | null = null;
  protected email: string | null = null;

  getInvitation() {
    this.http
      .get<{ name: string; email: string }>(`${environment.API_BASE_URL}/auth/get-invitation/${this.uuid}`)
      .subscribe({
        next: (res) => {
          this.name = res.name;
          this.email = res.email;
        },
      });
  }

  registerAction = async (): Promise<void> => {
    if (this.registerForm.invalid) return;
    const { username, password } = this.registerForm.getRawValue();
    try {
      const res = await firstValueFrom(
        this.http.post<ApiMessage>(
          `${environment.API_BASE_URL}/auth/register`,
          {
            uuid: this.uuid,
            username,
            password,
          },
          { withCredentials: true },
        ),
      );
      this.userService.fetchUser();
      this.notification.apiSuccess(res);
      await this.router.navigateByUrl('/dashboard');
    } catch (err) {
      this.notification.apiError(err);
    }
  };
}
