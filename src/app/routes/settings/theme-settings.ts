import { Component, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { Theme } from '../../../model/Theme';
import { AppearanceService } from '../../../services/appearance.service';
import { NotificationService } from '../../components/notifications/NotificationService';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { ThemeEditor } from '../../components/theme-editor/theme-editor';

@Component({
  selector: 'app-theme-settings',
  imports: [FormsModule, TranslatePipe, SubmitButton, ThemeEditor],
  template: `
    <label>
      {{ 'settings.theme' | translate }}
      <select [ngModel]="choice()" (ngModelChange)="choice.set($event)">
        <option value="SYSTEM">{{ 'settings.system' | translate }}</option>
        <option value="LIGHT">{{ 'settings.light' | translate }}</option>
        <option value="DARK">{{ 'settings.dark' | translate }}</option>
        <option value="CUSTOM">{{ 'settings.custom' | translate }}</option>
        @for (theme of appearance.catalog().published; track theme.id) {
          <option [value]="'published:' + theme.id">{{ theme.name }}</option>
        }
      </select>
    </label>
    @if (choice() === 'CUSTOM') {
      <app-theme-editor [palette]="palette()" (paletteChange)="palette.set($event)" />
    }
    <submit-button [text]="'settings.save-theme' | translate" [action]="save" />
  `,
  styles: ':host { display: grid; gap: 1rem; }',
})
export class ThemeSettings {
  readonly legacyMode = input.required<Theme>();
  protected readonly appearance = inject(AppearanceService);
  private readonly notification = inject(NotificationService);

  protected readonly choice = linkedSignal(() => {
    const saved = this.appearance.catalog().preferences;
    return saved?.publishedId ? `published:${saved.publishedId}` : (saved?.mode ?? this.legacyMode());
  });
  protected readonly palette = linkedSignal(
    () => this.appearance.catalog().preferences?.custom ?? this.appearance.defaultPalette(),
  );

  protected readonly save = async (): Promise<void> => {
    const choice = this.choice();
    const published = this.appearance.catalog().published.find((theme) => `published:${theme.id}` === choice);
    try {
      await this.appearance.save({
        mode: published ? 'CUSTOM' : (choice as Theme),
        publishedId: published?.id ?? null,
        custom: this.palette(),
      });
    } catch (error) {
      this.notification.apiError(error);
    }
  };
}
