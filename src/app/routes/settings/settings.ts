import { Component, ChangeDetectionStrategy, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Disclosure } from '../../components/disclosure/disclosure';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { FormsModule } from '@angular/forms';
import { User } from '../../../model/User';
import { UserService } from '../../../services/auth-service/user.service';
import { NotificationService } from '../../components/notifications/NotificationService';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AvatarCropper } from '../../components/avatar-cropper/avatar-cropper';
import { ThemeSettings } from './theme-settings';

@Component({
  selector: 'settings',
  imports: [Disclosure, SubmitButton, FormsModule, TranslatePipe, AvatarCropper, ThemeSettings],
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

  protected cropSource: ImageBitmap | null = null;
  protected profileImageUpdated = false;
  private savedImage: string | null = null;
  private draftUrl: string | null = null;
  private draftFile?: File;
  private selection = 0;

  protected get profileImagePreview(): string | null {
    return this.profileImageUpdated ? this.draftUrl : this.savedImage;
  }

  constructor(
    private userService: UserService,
    private notification: NotificationService,
    private translate: TranslateService,
  ) {
    userService.user$.pipe(takeUntilDestroyed()).subscribe((user) => (this.user = user ? { ...user } : null));
    userService.image$.pipe(takeUntilDestroyed()).subscribe((image) => (this.savedImage = image));
    inject(DestroyRef).onDestroy(() => {
      this.cancelCrop();
      this.releaseDraft();
    });
  }

  protected async onProfileImageSelected(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.cancelCrop();
    const selection = this.selection;
    try {
      const bitmap = await createImageBitmap(file);
      if (selection === this.selection) this.cropSource = bitmap;
      else bitmap.close();
    } catch {
      if (selection === this.selection) this.notification.error(this.translate.instant('settings.invalid-picture'));
    }
  }

  protected cancelCrop(): void {
    this.selection++;
    this.cropSource?.close();
    this.cropSource = null;
  }

  protected useCrop(file: File): void {
    this.cancelCrop();
    this.releaseDraft();
    this.draftFile = file;
    this.draftUrl = URL.createObjectURL(file);
    this.profileImageUpdated = true;
  }

  protected removePicture(): void {
    this.cancelCrop();
    this.releaseDraft();
    this.profileImageUpdated = true;
  }

  protected discardPicture(): void {
    this.cancelCrop();
    this.releaseDraft();
    this.profileImageUpdated = false;
  }

  private releaseDraft(): void {
    if (this.draftUrl) URL.revokeObjectURL(this.draftUrl);
    this.draftUrl = null;
    this.draftFile = undefined;
  }

  saveProfileAction = async () => {
    if (!this.user || this.cropSource) return;
    const selection = this.selection;
    const url = this.draftUrl;
    const changed = this.profileImageUpdated;
    const saved = await this.userService.updateUserSettings(this.user, changed, this.draftFile);
    if (saved && changed && selection === this.selection && url === this.draftUrl) this.discardPicture();
  };

  changePasswordAction = async () => {
    if (this.password.newPassword !== this.password.confirmPassword) {
      this.notification.info(this.translate.instant('base.passwords-no-match'));
      return;
    }
    await this.userService.updatePassword(this.password.currentPassword, this.password.newPassword);
  };
}
