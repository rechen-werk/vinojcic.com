import { Component, ElementRef, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Disclosure } from '../../components/disclosure/disclosure';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { FormsModule } from '@angular/forms';
import { User } from '../../../model/User';
import { UserService } from '../../../services/auth-service/user.service';
import { NotificationService } from '../../components/notifications/NotificationService';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'settings',
  imports: [Disclosure, SubmitButton, FormsModule, TranslatePipe],
  templateUrl: './settings.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './settings.scss',
})
export class Settings {
  user: User | null = null;
  password = {
    currentPassword: '',
    confirmPassword: '',
    newPassword: '',
  };

  @ViewChild('profileImageInput')
  private profileImageInput?: ElementRef<HTMLInputElement>;
  profileImageFile?: File;
  profileImagePreview: string | null = null;
  private profileImageUpdated = false;

  constructor(
    private userService: UserService,
    private notification: NotificationService,
    private translate: TranslateService,
  ) {
    userService.user$.pipe(takeUntilDestroyed()).subscribe((user) => (this.user = user ? { ...user } : null));
    userService.image$.pipe(takeUntilDestroyed()).subscribe((image) => (this.profileImagePreview = image));
  }

  triggerProfileImagePicker(): void {
    this.profileImageInput?.nativeElement.click();
  }

  async triggerDeleteProfilePicture(): Promise<void> {
    this.profileImagePreview = null;
    this.profileImageFile = undefined;
    this.profileImageUpdated = true;
  }

  onProfileImageSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.profileImageFile = file;
    const reader = new FileReader();
    reader.onload = () => {
      this.profileImagePreview = reader.result as string;
    };
    reader.readAsDataURL(file);
    this.profileImageUpdated = true;
    input.files = null;
  }

  saveProfileAction = async () => {
    if (!this.user) return;
    await this.userService.updateUserSettings(this.user, this.profileImageUpdated, this.profileImageFile);
  };

  changePasswordAction = async () => {
    if (this.password.newPassword !== this.password.confirmPassword) {
      this.notification.info(this.translate.instant('base.passwords-no-match'));
      return;
    }
    await this.userService.updatePassword(this.password.currentPassword, this.password.newPassword);
  };
}
