import {
  afterNextRender,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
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
  protected readonly cardWidth = CardComponent.cardWidth;
  protected touchStart?: Touch;

  private readonly fittingCount = signal(1);
  private readonly position = linkedSignal<number, number>({
    source: () => this.cards().length,
    computation: (count, previous) => {
      const selected = previous ? wrapIndex(previous.value, previous.source) : 0;
      return Math.min(selected, Math.max(0, count - 1));
    },
  });
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly changeDetector = inject(ChangeDetectorRef);
  private animation?: Animation;
  private readonly pendingMoves: (-1 | 1)[] = [];

  protected readonly visibleCount = computed(() => Math.min(this.fittingCount(), this.cards().length));
  protected readonly canMove = computed(() => this.visibleCount() < this.cards().length);
  protected readonly cardIndex = computed(() => wrapIndex(this.position(), this.cards().length));
  protected readonly viewportWidth = computed(
    () => this.visibleCount() * this.cardWidth + Math.max(0, this.visibleCount() - 1) * this.cardGap,
  );
  protected readonly trackCards = computed(() => {
    const cards = this.cards();
    if (!this.canMove()) return cards.map((card, index) => ({ card, position: index, visible: true }));

    // Keep an extra card on each side so the next card is already on the track at either end of the loop.
    return Array.from({ length: this.visibleCount() + 2 }, (_, slot) => {
      const position = this.position() + slot - 1;
      return {
        card: cards[wrapIndex(position, cards.length)],
        position,
        visible: slot > 0 && slot <= this.visibleCount(),
      };
    });
  });
  protected readonly dots = computed(() => this.cards().map((_, index) => index));

  constructor() {
    const { nativeElement } = inject(ElementRef<HTMLElement>);
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.stopAnimation());

    afterNextRender(() => {
      const observer = new ResizeObserver(([entry]) => {
        const width = entry.contentRect.width;
        const fittingCount = Math.max(1, Math.floor((width + this.cardGap) / (this.cardWidth + this.cardGap)));
        if (fittingCount !== this.fittingCount()) {
          this.fittingCount.set(fittingCount);
          this.animation?.finish();
        }
      });
      observer.observe(nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected move(direction: -1 | 1): void {
    if (!this.canMove()) return;
    if (this.animation) {
      this.pendingMoves.push(direction);
      return;
    }

    const track = this.track().nativeElement;
    const width = track.getBoundingClientRect().width;
    if (!width || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.position.update((position) => position + direction);
      return;
    }

    const step = Math.min(width, this.cardWidth) + this.cardGap;
    const animation = track.animate(
      [{ transform: `translateX(${-step}px)` }, { transform: `translateX(${-(1 + direction) * step}px)` }],
      { duration: 280, easing: 'ease-in-out', fill: 'forwards' },
    );
    this.animation = animation;
    animation.onfinish = () => {
      if (this.animation !== animation) return;

      this.position.update((position) => position + direction);
      // Recenter the track after rendering the new card window, before removing the animation's final frame.
      this.changeDetector.detectChanges();
      animation.cancel();
      this.animation = undefined;

      const next = this.pendingMoves.shift();
      if (next && this.canMove()) this.move(next);
      else this.pendingMoves.length = 0;
    };
  }

  protected selectCard(index: number): void {
    this.stopAnimation();
    this.position.set(index);
  }

  private stopAnimation(): void {
    this.animation?.cancel();
    this.animation = undefined;
    this.pendingMoves.length = 0;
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

function wrapIndex(position: number, count: number): number {
  return count ? ((position % count) + count) % count : 0;
}
