import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

interface Point {
  x: number;
  y: number;
}

const MAX_ZOOM = 3;
const ZOOM_STEP = 1.2;

@Component({
  selector: 'app-avatar-cropper',
  imports: [TranslatePipe],
  templateUrl: './avatar-cropper.html',
  styleUrl: './avatar-cropper.scss',
})
export class AvatarCropper {
  readonly image = input.required<ImageBitmap>();
  readonly cropped = output<File>();
  readonly cancelled = output<void>();
  protected readonly crop = linkedSignal(() => {
    const { width, height } = this.image();
    return { x: width / 2, y: height / 2, zoom: 1 };
  });
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly pointers = new Map<number, Point>();
  private readonly destroyRef = inject(DestroyRef);
  protected readonly maxZoom = MAX_ZOOM;

  constructor() {
    effect(() => this.draw());
  }

  protected startGesture(event: PointerEvent, canvas: HTMLCanvasElement): void {
    if (event.button !== 0 || this.pointers.size >= 2) return;
    canvas.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  protected moveGesture(event: PointerEvent, canvas: HTMLCanvasElement): void {
    const previous = this.pointers.get(event.pointerId);
    if (!previous) return;
    const current = { x: event.clientX, y: event.clientY };
    const other = [...this.pointers].find(([id]) => id !== event.pointerId)?.[1];
    this.pointers.set(event.pointerId, current);
    const before = other ? midpoint(previous, other) : previous;
    const after = other ? midpoint(current, other) : current;
    const distance = other ? Math.hypot(previous.x - other.x, previous.y - other.y) : 0;
    const scale = other && distance ? Math.hypot(current.x - other.x, current.y - other.y) / distance : 1;
    this.transform(scale, this.relativePoint(before, canvas), this.relativePoint(after, canvas));
  }

  protected stopGesture(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
  }

  protected wheel(event: WheelEvent, canvas: HTMLCanvasElement): void {
    if (event.ctrlKey || !event.deltaY) return;
    event.preventDefault();
    const point = this.relativePoint({ x: event.clientX, y: event.clientY }, canvas);
    this.transform(event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP, point, point);
  }

  protected zoomBy(direction: number): void {
    this.transform(ZOOM_STEP ** direction, { x: 0, y: 0 }, { x: 0, y: 0 });
  }

  protected handleKey(event: KeyboardEvent): void {
    const step = 0.05;
    const offsets: Record<string, Point> = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    };
    const offset = offsets[event.key];
    if (offset) this.transform(1, { x: 0, y: 0 }, offset);
    else if (event.key === '+' || event.key === '=') this.zoomBy(1);
    else if (event.key === '-') this.zoomBy(-1);
    else return;
    event.preventDefault();
  }

  protected apply(): void {
    this.draw()?.toBlob((blob) => {
      if (blob && !this.destroyRef.destroyed) this.cropped.emit(new File([blob], 'profile.png', { type: blob.type }));
    }, 'image/png');
  }

  private relativePoint(point: Point, canvas: HTMLCanvasElement): Point {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (point.x - bounds.left) / bounds.width - 0.5,
      y: (point.y - bounds.top) / bounds.height - 0.5,
    };
  }

  private transform(scale: number, before: Point, after: Point): void {
    const { width, height } = this.image();
    const crop = this.crop();
    const minSide = Math.min(width, height);
    const zoom = clamp(crop.zoom * scale, 1, MAX_ZOOM);
    const oldSize = minSide / crop.zoom;
    const size = minSide / zoom;
    this.crop.set({
      zoom,
      x: clamp(crop.x + before.x * oldSize - after.x * size, size / 2, width - size / 2),
      y: clamp(crop.y + before.y * oldSize - after.y * size, size / 2, height - size / 2),
    });
  }

  private draw(): HTMLCanvasElement | undefined {
    const image = this.image();
    const { x, y, zoom } = this.crop();
    const canvas = this.canvas()?.nativeElement;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !image.width || !image.height) return;
    const size = Math.min(image.width, image.height) / zoom;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, x - size / 2, y - size / 2, size, size, 0, 0, canvas.width, canvas.height);
    return canvas;
  }
}

function midpoint(first: Point, second: Point): Point {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
