import {Component, EventEmitter, HostListener, Input, Output, ChangeDetectionStrategy} from '@angular/core';

@Component({
  selector: 'app-dialog',
  imports: [],
  templateUrl: './dialog.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dialog.scss',
})
export class Dialog {
  @Input() open = false;
  @Input() title?: string;

  @Output() closed = new EventEmitter<void>();

  private dragging = false;
  private dragPointerId: number | null = null;

  private startClientX = 0;
  private startClientY = 0;

  private startDx = 0;
  private startDy = 0;

  dx = 0;
  dy = 0;

  close(): void {
    this.closed.emit();
    this.dx = 0;
    this.dy = 0;
  }

  onBackdropMouseDown(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  onTitleBarPointerDown(event: PointerEvent): void {
    if (!this.open) return;

    const target = event.target as HTMLElement | null;
    if (target?.closest('.dialog-close')) return;

    event.preventDefault();

    this.dragging = true;
    this.dragPointerId = event.pointerId;

    this.startClientX = event.clientX;
    this.startClientY = event.clientY;

    this.startDx = this.dx;
    this.startDy = this.dy;

    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  @HostListener('window:pointermove', ['$event'])
  onWindowPointerMove(event: PointerEvent): void {
    if (!this.dragging) return;
    if (this.dragPointerId !== event.pointerId) return;

    const deltaX = event.clientX - this.startClientX;
    const deltaY = event.clientY - this.startClientY;

    this.dx = this.startDx + deltaX;
    this.dy = this.startDy + deltaY;
  }

  @HostListener('window:pointerup', ['$event'])
  onWindowPointerUp(event: PointerEvent): void {
    if (this.dragPointerId !== event.pointerId) return;

    this.dragging = false;
    this.dragPointerId = null;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) this.close();
  }
}
