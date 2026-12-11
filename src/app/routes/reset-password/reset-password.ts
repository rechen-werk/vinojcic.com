import { Component, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule, NgForm, ReactiveFormsModule } from '@angular/forms';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { environment } from '../../../environments/environment';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { UserService } from '../../../services/auth-service/user.service';
import { NotificationService } from '../../components/notifications/NotificationService';
import { firstValueFrom } from 'rxjs';
import { OkStatusMessage } from '../../../model/OkStatusMessage';

@Component({
  selector: 'app-reset-password',
  imports: [FormsModule, ReactiveFormsModule, SubmitButton, TranslatePipe],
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
    private readonly translate: TranslateService,
  ) {
    this.uuid = this.route.snapshot.paramMap.get('uuid');
    this.getUserData();
  }

  @ViewChild('resetPasswordForm') private resetPasswordForm!: NgForm;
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
    if (this.resetPasswordForm.value.password !== this.resetPasswordForm.value.confirmPassword) {
      this.notification.warning(this.translate.instant('base.passwords-no-match'));
      return;
    }
    try {
      const res = await firstValueFrom(
        this.http.post<OkStatusMessage>(
          `${environment.API_BASE_URL}/auth/reset-password`,
          {
            uuid: this.uuid,
            password: this.resetPasswordForm.value.password,
          },
          { withCredentials: true },
        ),
      );
      this.userService.fetchUser();
      this.userService.refreshImage();
      this.notification.success(res.message);
      await this.router.navigateByUrl('/login');
    } catch (err: any) {
      this.notification.error(err.message);
    }
  };
}
