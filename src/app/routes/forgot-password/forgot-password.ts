import { Component, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { FormsModule, NgForm } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { OkStatusMessage } from '../../../model/OkStatusMessage';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { NotificationService } from '../../components/notifications/NotificationService';

@Component({
  selector: 'app-forgot-password',
  imports: [TranslatePipe, SubmitButton, FormsModule],
  templateUrl: './forgot-password.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './forgot-password.scss',
})
export class ForgotPassword {
  @ViewChild('forgotPasswordForm') private forgotPasswordForm!: NgForm;

  constructor(
    private http: HttpClient,
    private notification: NotificationService,
  ) {}

  forgotPasswordAction = async (): Promise<void> => {
    try {
      let message = await firstValueFrom(
        this.http.post<OkStatusMessage>(
          `${environment.API_BASE_URL}/auth/request-password-reset`,
          {
            email: this.forgotPasswordForm.value.email,
          },
          { withCredentials: true },
        ),
      );
      this.notification.success(message.message);
    } catch (err: any) {
      this.notification.error(err.error.message);
    }
  };
}
