import { Component, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ThemePalette } from '../../../model/Theme';

@Component({
  selector: 'app-theme-editor',
  imports: [FormsModule, TranslatePipe],
  templateUrl: './theme-editor.html',
  styleUrl: './theme-editor.scss',
})
export class ThemeEditor {
  readonly palette = model.required<ThemePalette>();
  protected readonly colors = ['background', 'surface', 'text', 'accent'] as const;

  protected change<K extends keyof ThemePalette>(key: K, value: ThemePalette[K]): void {
    this.palette.update((palette) => ({ ...palette, [key]: value }));
  }
}
