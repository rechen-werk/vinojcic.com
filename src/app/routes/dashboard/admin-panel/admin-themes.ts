import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { AppearanceService } from '../../../../services/appearance.service';
import { NotificationService } from '../../../components/notifications/NotificationService';
import { SubmitButton } from '../../../components/submit-button/submit-button';
import { ThemeEditor } from '../../../components/theme-editor/theme-editor';

@Component({
  selector: 'app-admin-themes',
  imports: [FormsModule, TranslatePipe, ThemeEditor, SubmitButton],
  template: `
    <h2>{{ 'admin-panel.themes' | translate }}</h2>
    <label>
      {{ 'base.name' | translate }}
      <input [(ngModel)]="name" maxlength="60" required />
    </label>
    <app-theme-editor [(palette)]="palette" />
    <submit-button [text]="'admin-panel.publish-theme' | translate" [disabled]="!name.trim()" [action]="publish" />
    @if (appearance.catalog().published.length) {
      <ul>
        @for (theme of appearance.catalog().published; track theme.id) {
          <li>{{ theme.name }}</li>
        }
      </ul>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 1rem;
      padding: clamp(1rem, 3vw, 1.5rem);
      border: 1px solid var(--color-border);
      border-radius: 0.75rem;
      background: var(--color-surface);
    }
    h2 {
      margin: 0;
      text-align: start;
    }
  `,
})
export class AdminThemes {
  protected readonly appearance = inject(AppearanceService);
  private readonly notification = inject(NotificationService);
  protected name = '';
  protected palette = this.appearance.defaultPalette();

  protected readonly publish = async (): Promise<void> => {
    const name = this.name.trim();
    if (!name) return;
    try {
      await this.appearance.publish({ name, palette: this.palette });
      this.name = '';
    } catch (error) {
      this.notification.apiError(error);
    }
  };
}
