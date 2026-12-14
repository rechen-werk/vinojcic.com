import { Component, ChangeDetectionStrategy, DestroyRef, computed, inject, linkedSignal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Disclosure } from '../../components/disclosure/disclosure';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Theme } from '../../../model/Theme';
import { User } from '../../../model/User';
import { Language } from '../../../model/Language';
import { UserService } from '../../../services/auth-service/user.service';
import { NotificationService } from '../../components/notifications/NotificationService';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AvatarCropper } from '../../components/avatar-cropper/avatar-cropper';
import { AppearanceService } from '../../../services/appearance.service';
import { matchingPasswords, newPasswordValidators } from '../../forms/validators';

type ThemeChoice = Exclude<Theme, 'CUSTOM'> | `published:${number}`;

@Component({
  selector: 'settings',
  imports: [Disclosure, SubmitButton, FormsModule, ReactiveFormsModule, RouterLink, TranslatePipe, AvatarCropper],
  templateUrl: './settings.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './settings.scss',
})
export class Settings {
  user: User | null = null;
  private readonly forms = inject(FormBuilder).nonNullable;
  protected readonly profileForm = this.forms.group({
    name: ['', Validators.maxLength(255)],
    language: this.forms.control<Language>('EN'),
  });
  protected readonly passwordForm = this.forms.group(
    {
      currentPassword: ['', Validators.required],
      confirmPassword: ['', Validators.required],
      password: ['', newPasswordValidators],
    },
    { validators: matchingPasswords },
  );

  protected readonly cropSource = signal<ImageBitmap | null>(null);
  protected readonly appearance = inject(AppearanceService);
  protected readonly savingProfile = signal(false);
  private readonly legacyTheme = signal<Theme>('SYSTEM');
  private readonly savedTheme = computed<ThemeChoice>(() => {
    const { preferences, published } = this.appearance.catalog();
    const publishedId = preferences?.publishedId;
    if (publishedId != null && published.some(({ id }) => id === publishedId)) return `published:${publishedId}`;
    const mode = preferences?.mode ?? this.legacyTheme();
    return mode === 'CUSTOM' ? 'SYSTEM' : mode;
  });
  protected readonly themeChoice = linkedSignal(this.savedTheme);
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
    userService.user$.pipe(takeUntilDestroyed()).subscribe((user) => {
      this.user = user;
      this.profileForm.reset({ name: user?.name ?? '', language: user?.language ?? 'EN' });
      this.legacyTheme.set(user?.theme ?? 'SYSTEM');
    });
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
    if (!this.user || this.cropSource() || this.profileForm.invalid || this.savingProfile()) return;
    const user = { ...this.user, ...this.profileForm.getRawValue() };
    const selection = this.selection;
    const draft = this.draft();
    const choice = this.themeChoice();
    const themeChanged = this.appearance.ready() && choice !== this.savedTheme();
    this.savingProfile.set(true);
    try {
      const saved = await this.userService.updateUserSettings(user, draft !== null, draft?.file);
      if (!saved) return;
      if (draft && selection === this.selection && draft === this.draft()) this.discardPicture();
      if (themeChanged && this.user?.username === user.username) {
        const publishedId = choice.startsWith('published:') ? Number(choice.slice('published:'.length)) : null;
        await this.appearance.save({
          mode: publishedId === null ? (choice as Exclude<Theme, 'CUSTOM'>) : 'CUSTOM',
          publishedId,
          custom: null,
        });
      }
    } catch (error) {
      this.notification.apiError(error);
    } finally {
      this.savingProfile.set(false);
    }
  };

  changePasswordAction = async () => {
    if (this.passwordForm.invalid) return;
    const { currentPassword, password } = this.passwordForm.getRawValue();
    await this.userService.updatePassword(currentPassword, password);
  };
}
