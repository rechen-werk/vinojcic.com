import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Card } from '../../../model/Card';
import { CardComponent } from './card/card.component';

@Component({
  selector: 'cards',
  imports: [CardComponent, TranslatePipe],
  templateUrl: './cards.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './cards.component.scss',
  host: {
    '(touchstart)': 'onTouchStart($event)',
    '(touchend)': 'onTouchEnd($event)',
    '(touchcancel)': 'touchStart = undefined',
  },
})
export class CardsComponent {
  readonly cards = input.required<readonly Card[]>();
  protected readonly cardGap = 24;
  protected touchStart?: Touch;

  private readonly visibleCount = signal(1);
  private readonly lastIndex = computed(() => Math.max(0, this.cards().length - this.visibleCount()));
  protected readonly cardIndex = linkedSignal<number, number>({
    source: this.lastIndex,
    computation: (lastIndex, previous) => Math.min(previous?.value ?? 0, lastIndex),
  });
  protected readonly visible = computed(() => {
    const start = this.cardIndex();
    return this.cards().slice(start, start + this.visibleCount());
  });
  protected readonly dots = computed(() => Array.from({ length: this.lastIndex() + 1 }, (_, index) => index));

  constructor() {
    const { nativeElement } = inject(ElementRef<HTMLElement>);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const observer = new ResizeObserver(([entry]) => {
        const width = entry.contentRect.width;
        const visibleCount = Math.floor((width + this.cardGap) / (CardComponent.cardWidth + this.cardGap));
        this.visibleCount.set(Math.max(1, visibleCount));
      });
      observer.observe(nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected move(direction: -1 | 1): void {
    const count = this.dots().length;
    this.cardIndex.set((this.cardIndex() + direction + count) % count);
  }

  protected onTouchStart(event: TouchEvent): void {
    this.touchStart = event.touches.length === 1 ? event.touches[0] : undefined;
  }

  protected onTouchEnd(event: TouchEvent): void {
    const start = this.touchStart;
    this.touchStart = undefined;
    if (!start) return;

    const end = Array.from(event.changedTouches).find((touch) => touch.identifier === start.identifier);
    if (!end) return;

    const horizontal = end.clientX - start.clientX;
    const vertical = end.clientY - start.clientY;
    if (Math.abs(horizontal) > Math.max(50, Math.abs(vertical) * 1.25)) {
      this.move(horizontal < 0 ? 1 : -1);
    }
  }
}
