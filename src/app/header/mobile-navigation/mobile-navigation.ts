import { Dialog } from '@angular/cdk/dialog';
import { createGlobalPositionStrategy } from '@angular/cdk/overlay';
import { Component, DestroyRef, Injector, TemplateRef, inject, input, output, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { Language } from '../../../model/Language';

@Component({
  selector: 'app-mobile-navigation',
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './mobile-navigation.html',
  styleUrl: './mobile-navigation.scss',
})
export class MobileNavigation {
  readonly links = input.required<readonly { path: string; label: string }[]>();
  readonly languages = input.required<readonly { code: Language; name: string }[]>();
  readonly language = input.required<Language>();
  readonly signedIn = input.required<boolean>();
  readonly languageChange = output<Language>();
  readonly logout = output<void>();

  protected readonly languagePickerOpen = signal(false);

  private readonly dialog = inject(Dialog);
  private readonly injector = inject(Injector);
  private readonly dialogId = 'mobile-navigation';

  constructor() {
    inject(DestroyRef).onDestroy(() => this.dialog.getDialogById(this.dialogId)?.close());
  }

  protected open(template: TemplateRef<unknown>, trigger: HTMLButtonElement): void {
    if (this.dialog.getDialogById(this.dialogId)) return;

    this.languagePickerOpen.set(false);
    this.dialog.open(template, {
      id: this.dialogId,
      ariaLabelledBy: 'mobile-navigation-title',
      ariaModal: true,
      width: '22rem',
      maxWidth: 'calc(100vw - 3rem)',
      height: '100dvh',
      positionStrategy: createGlobalPositionStrategy(this.injector).right().top(),
      restoreFocus: trigger,
    });
  }

  protected chooseLanguage(language: Language, trigger: HTMLButtonElement): void {
    this.languageChange.emit(language);
    this.languagePickerOpen.set(false);
    trigger.focus();
  }
}
