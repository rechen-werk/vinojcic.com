import { Component, ChangeDetectionStrategy, DestroyRef, computed, inject, signal } from '@angular/core';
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

  protected readonly cropSource = signal<ImageBitmap | null>(null);
  private readonly savedImage = signal<string | null>(null);
  private readonly draft = signal<{ file?: File; url: string | null } | null>(null);
  protected readonly profileImageUpdated = computed(() => this.draft() !== null);
  protected readonly profileImagePreview = computed(() => {
    const draft = this.draft();
    return draft ? draft.url : this.savedImage();
  });
  private selection = 0;

  constructor(
    private userService: UserService,
    private notification: NotificationService,
    private translate: TranslateService,
  ) {
    userService.user$.pipe(takeUntilDestroyed()).subscribe((user) => (this.user = user ? { ...user } : null));
    userService.image$.pipe(takeUntilDestroyed()).subscribe((image) => this.savedImage.set(image));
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
      if (selection === this.selection) this.cropSource.set(bitmap);
      else bitmap.close();
    } catch {
      if (selection === this.selection) this.notification.error(this.translate.instant('settings.invalid-picture'));
    }
  }

  protected cancelCrop(): void {
    this.selection++;
    this.cropSource()?.close();
    this.cropSource.set(null);
  }

  protected useCrop(file: File): void {
    this.cancelCrop();
    this.releaseDraft();
    this.draft.set({ file, url: URL.createObjectURL(file) });
  }

  protected removePicture(): void {
    this.cancelCrop();
    this.releaseDraft();
    this.draft.set({ url: null });
  }

  protected discardPicture(): void {
    this.cancelCrop();
    this.releaseDraft();
  }

  private releaseDraft(): void {
    const url = this.draft()?.url;
    if (url) URL.revokeObjectURL(url);
    this.draft.set(null);
  }

  saveProfileAction = async () => {
    if (!this.user || this.cropSource()) return;
    const selection = this.selection;
    const draft = this.draft();
    const saved = await this.userService.updateUserSettings(this.user, draft !== null, draft?.file);
    if (saved && draft && selection === this.selection && draft === this.draft()) this.discardPicture();
  };

  changePasswordAction = async () => {
    if (this.password.newPassword !== this.password.confirmPassword) {
      this.notification.info(this.translate.instant('base.passwords-no-match'));
      return;
    }
    await this.userService.updatePassword(this.password.currentPassword, this.password.newPassword);
  };
}
