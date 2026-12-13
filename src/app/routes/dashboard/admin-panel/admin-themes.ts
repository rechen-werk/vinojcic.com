import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { PublishedTheme, validThemeColor } from '../../../../model/Theme';
import { defaultPalette } from '../../../../model/ThemeColors';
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
    <submit-button [text]="'admin-panel.publish-theme' | translate" [disabled]="!canPublish" [action]="publish" />
    @if (appearance.catalog().published.length) {
      <h3>{{ 'admin-panel.published-themes' | translate }}</h3>
      <ul>
        @for (theme of appearance.catalog().published; track theme.id) {
          <li>
            <span>{{ theme.name }}</span>
            <button
              type="button"
              class="button--danger"
              [attr.aria-label]="'admin-panel.delete-theme-label' | translate: { name: theme.name }"
              [disabled]="deleting().has(theme.id)"
              (click)="remove(theme)">
              {{ 'admin-panel.delete-theme' | translate }}
            </button>
          </li>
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
    h3,
    ul {
      margin: 0;
    }
    ul {
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      border-block-start: 1px solid var(--color-border);
      padding-block: 0.5rem;
      overflow-wrap: anywhere;
    }
  `,
})
export class AdminThemes {
  protected readonly appearance = inject(AppearanceService);
  private readonly notification = inject(NotificationService);
  private readonly translate = inject(TranslateService);
  protected readonly deleting = signal(new Set<number>());
  protected name = '';
  protected palette = defaultPalette(inject(DOCUMENT));

  protected get canPublish(): boolean {
    return !!this.name.trim() && Object.values(this.palette.overrides ?? {}).every(validThemeColor);
  }

  protected readonly publish = async (): Promise<void> => {
    if (!this.canPublish) return;
    const name = this.name.trim();
    try {
      await this.appearance.publish({ name, palette: this.palette });
      this.name = '';
    } catch (error) {
      this.notification.apiError(error);
    }
  };

  protected async remove(theme: PublishedTheme): Promise<void> {
    if (this.deleting().has(theme.id)) return;
    if (!confirm(this.translate.instant('admin-panel.confirm-delete-theme', { name: theme.name }))) return;
    this.deleting.update((ids) => new Set(ids).add(theme.id));
    try {
      await this.appearance.deletePublished(theme.id);
    } catch (error) {
      this.notification.apiError(error);
    } finally {
      this.deleting.update((ids) => {
        const remaining = new Set(ids);
        remaining.delete(theme.id);
        return remaining;
      });
    }
  }
}
