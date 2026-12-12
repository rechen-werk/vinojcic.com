import { Component, ElementRef, effect, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-avatar-cropper',
  imports: [FormsModule, TranslatePipe],
  templateUrl: './avatar-cropper.html',
  styleUrl: './avatar-cropper.scss',
})
export class AvatarCropper {
  readonly image = input.required<ImageBitmap>();
  readonly cropped = output<File>();
  readonly cancelled = output<void>();
  protected readonly zoom = signal(100);
  protected readonly x = signal(50);
  protected readonly y = signal(50);
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private pointer?: { id: number; x: number; y: number };

  constructor() {
    effect(() => {
      const image = this.image();
      const zoom = this.zoom() / 100;
      const x = this.x() / 100;
      const y = this.y() / 100;
      const canvas = this.canvas()?.nativeElement;
      const context = canvas?.getContext('2d');
      if (!canvas || !context || !image.width || !image.height) return;

      const size = Math.min(image.width, image.height) / zoom;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(
        image,
        (image.width - size) * x,
        (image.height - size) * y,
        size,
        size,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    });
  }

  protected startDrag(event: PointerEvent, canvas: HTMLCanvasElement): void {
    canvas.setPointerCapture(event.pointerId);
    this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  protected moveDrag(event: PointerEvent, canvas: HTMLCanvasElement): void {
    const pointer = this.pointer;
    if (pointer?.id !== event.pointerId) return;
    const scale = 100 / canvas.clientWidth;
    this.x.update((x) => clampPosition(x - (event.clientX - pointer.x) * scale));
    this.y.update((y) => clampPosition(y - (event.clientY - pointer.y) * scale));
    this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  protected stopDrag(event: PointerEvent): void {
    if (this.pointer?.id === event.pointerId) this.pointer = undefined;
  }

  protected apply(): void {
    this.canvas()?.nativeElement.toBlob((blob) => {
      if (blob) this.cropped.emit(new File([blob], 'profile.png', { type: blob.type }));
    }, 'image/png');
  }
}

function clampPosition(value: number): number {
  return Math.min(100, Math.max(0, value));
}
