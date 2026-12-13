import { DOCUMENT } from '@angular/common';
import { Component, ElementRef, afterRenderEffect, computed, inject, model, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';
import { ThemePalette, paletteStyles, validThemeColor } from '../../../model/Theme';
import {
  ThemeColor,
  defaultPalette,
  primaryThemeColors,
  themeColorGroups,
  themeColors,
} from '../../../model/ThemeColors';

@Component({
  selector: 'app-theme-editor',
  imports: [FormsModule, TranslatePipe],
  templateUrl: './theme-editor.html',
  styleUrls: ['./theme-editor.scss', './theme-preview.scss'],
})
export class ThemeEditor {
  readonly palette = model.required<ThemePalette>();
  private readonly document = inject(DOCUMENT);
  protected readonly colors = primaryThemeColors;
  protected readonly groups = Object.entries(themeColorGroups);
  protected readonly styles = computed(() => paletteStyles(this.palette()));
  protected readonly validColor = validThemeColor;
  protected readonly pickerColors = signal<Partial<Record<ThemeColor, string>>>({});
  private readonly preview = viewChild.required<ElementRef<HTMLElement>>('preview');
  private context?: CanvasRenderingContext2D | null;

  constructor() {
    afterRenderEffect({
      read: () => {
        this.styles();
        const element = this.preview().nativeElement;
        const computedStyle = element.ownerDocument.defaultView?.getComputedStyle(element);
        const context = (this.context ??= element.ownerDocument
          .createElement('canvas')
          .getContext('2d', { willReadFrequently: true }));
        if (!computedStyle || !context) return;

        const colors: Partial<Record<ThemeColor, string>> = {};
        for (const token of themeColors) {
          const value = this.palette().overrides?.[token];
          if (value && validThemeColor(value)) {
            colors[token] = value;
            continue;
          }
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = '#000000';
          context.fillStyle = computedStyle.getPropertyValue(`--color-${token}`).trim();
          context.fillRect(0, 0, 1, 1);
          const channels = Array.from(context.getImageData(0, 0, 1, 1).data);
          if (channels[3] === 255) channels.pop();
          colors[token] = '#' + channels.map((channel) => channel.toString(16).padStart(2, '0')).join('');
        }
        this.pickerColors.set(colors);
      },
    });
  }

  protected change(key: (typeof primaryThemeColors)[number], value: string): void {
    this.palette.update((palette) => ({ ...palette, [key]: value }));
  }

  protected changeBase(base: ThemePalette['base']): void {
    const palette = this.palette();
    const before = defaultPalette(this.document, palette.base);
    const after = defaultPalette(this.document, base);
    const updated = { ...palette, base };
    for (const color of this.colors) {
      if (updated[color] === before[color]) updated[color] = after[color];
    }
    this.palette.set(updated);
  }

  protected changeOverride(token: ThemeColor, value: string): void {
    const overrides = { ...this.palette().overrides };
    if (value.trim()) overrides[token] = value.trim();
    else delete overrides[token];
    this.palette.update((palette) => ({ ...palette, overrides }));
  }

  protected pickOverride(token: ThemeColor, color: string): void {
    this.changeOverride(token, color + (this.pickerColors()[token]?.slice(7) ?? ''));
  }
}
