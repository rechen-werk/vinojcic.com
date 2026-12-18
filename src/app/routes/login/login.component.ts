import { Component, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Router } from '@angular/router';
import { UserService } from '../../../services/auth-service/user.service';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from '../../components/notifications/NotificationService';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ForgotPassword } from '../forgot-password/forgot-password';
import { DialogService } from '../../components/dialogs/DialogService';

@Component({
  selector: 'app-login',
  imports: [FormsModule, SubmitButton, TranslatePipe],
  templateUrl: 'login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: 'login.component.scss',
})
export class LoginComponent {
  constructor(
    private http: HttpClient,
    private userService: UserService,
    private router: Router,
    private notification: NotificationService,
    private dialog: DialogService,
    private translate: TranslateService,
  ) {}

  @ViewChild('loginForm') private loginForm!: NgForm;

  loginAction = async (): Promise<void> => {
    try {
      await firstValueFrom(
        this.http.post(
          `${environment.API_BASE_URL}/auth/login`,
          {
            username: this.loginForm.value.username,
            password: this.loginForm.value.password,
          },
          { withCredentials: true },
        ),
      );
      this.userService.fetchUser();
      this.userService.refreshImage();
      await this.router.navigateByUrl('/dashboard');
    } catch (err) {
      this.notification.apiError(err);
    }
  };

  openForgotPassword(trigger: HTMLElement): void {
    this.dialog.openComponent(ForgotPassword, { title: this.translate.instant('forgot-password.title'), trigger });
  }
}
