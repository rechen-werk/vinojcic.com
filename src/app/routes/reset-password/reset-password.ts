import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { TranslatePipe } from '@ngx-translate/core';
import { environment } from '../../../environments/environment';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { UserService } from '../../../services/auth-service/user.service';
import { NotificationService } from '../../components/notifications/NotificationService';
import { firstValueFrom } from 'rxjs';
import { ApiMessage } from '../../../model/ApiMessage';
import { matchingPasswords, newPasswordValidators } from '../../forms/validators';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, SubmitButton, TranslatePipe],
  templateUrl: './reset-password.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './reset-password.scss',
})
export class ResetPassword {
  constructor(
    private readonly router: Router,
    private readonly http: HttpClient,
    private readonly route: ActivatedRoute,
    private readonly userService: UserService,
    private readonly notification: NotificationService,
  ) {
    this.uuid = this.route.snapshot.paramMap.get('uuid');
    this.getUserData();
  }

  protected readonly resetPasswordForm = inject(FormBuilder).nonNullable.group(
    {
      password: ['', newPasswordValidators],
      confirmPassword: ['', Validators.required],
    },
    { validators: matchingPasswords },
  );
  protected uuid: string | null = null;
  protected name: string | null = null;
  protected email: string | null = null;

  getUserData() {
    this.http
      .get<{ name: string; email: string; language: string }>(
        `${environment.API_BASE_URL}/auth/get-password-reset/${this.uuid}`,
      )
      .subscribe({
        next: (res) => {
          this.name = res.name;
          this.email = res.email;
          this.userService.setLang(res.language);
        },
      });
  }

  resetPasswordAction = async (): Promise<void> => {
    if (this.resetPasswordForm.invalid) return;
    try {
      const res = await firstValueFrom(
        this.http.post<ApiMessage>(
          `${environment.API_BASE_URL}/auth/reset-password`,
          {
            uuid: this.uuid,
            password: this.resetPasswordForm.controls.password.value,
          },
          { withCredentials: true },
        ),
      );
      this.userService.fetchUser();
      this.userService.refreshImage();
      this.notification.apiSuccess(res);
      await this.router.navigateByUrl('/login');
    } catch (err) {
      this.notification.apiError(err);
    }
  };
}
