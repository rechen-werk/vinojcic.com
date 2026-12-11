import { Component, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../services/auth-service/user.service';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from '../../components/notifications/NotificationService';
import { OkStatusMessage } from '../../../model/OkStatusMessage';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-register',
  imports: [FormsModule, SubmitButton, TranslatePipe],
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
    private readonly translate: TranslateService,
  ) {
    this.uuid = this.route.snapshot.paramMap.get('uuid');
    this.getInvitation();
  }

  @ViewChild('registerForm') private registerForm!: NgForm;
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
    if (this.registerForm.value.password !== this.registerForm.value.confirmPassword) {
      this.notification.warning(this.translate.instant('base.passwords-no-match'));
      return;
    }
    try {
      const res = await firstValueFrom(
        this.http.post<OkStatusMessage>(
          `${environment.API_BASE_URL}/auth/register`,
          {
            uuid: this.uuid,
            username: this.registerForm.value.username,
            password: this.registerForm.value.password,
          },
          { withCredentials: true },
        ),
      );
      this.userService.fetchUser();
      this.notification.success(res.message);
      await this.router.navigateByUrl('/dashboard');
    } catch (err: any) {
      this.notification.error(err.message);
    }
  };
}
