import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { Card, Position } from '../../../model/Card';
import { CardsComponent } from './cards.component';

describe('CardsComponent', () => {
  const cards: Card[] = Array.from({ length: 4 }, (_, index) => ({
    img: '',
    imgPosition: Position.TOP,
    titleKey: `Card ${index + 1}`,
    descriptionKey: '',
  }));

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CardsComponent],
      providers: [provideTranslateService()],
    });
  });

  function createCarousel(items: Card[]) {
    const fixture = TestBed.createComponent(CardsComponent);
    const host: HTMLElement = fixture.nativeElement;
    host.style.width = '300px';
    fixture.componentRef.setInput('cards', items);
    fixture.detectChanges();
    return { fixture, host };
  }

  function visibleTitles(host: HTMLElement): string[] {
    return Array.from(host.querySelectorAll('card:not([inert]) h4'), (heading) => heading.textContent?.trim() ?? '');
  }

  function activeDot(host: HTMLElement): number {
    return [...host.querySelectorAll('.dot')].indexOf(host.querySelector('.active')!);
  }

  it('updates only its own selection and keeps the selected dot aligned on resize', async () => {
    const first = createCarousel(cards);
    const second = createCarousel(cards);

    second.host.querySelector<HTMLButtonElement>('.left')!.click();
    expect(activeDot(first.host)).toBe(0);
    await expect.poll(() => activeDot(second.host)).toBe(3);

    second.host.style.width = '624px';
    await expect
      .poll(() => {
        second.fixture.detectChanges();
        return visibleTitles(second.host);
      })
      .toEqual(['Card 4', 'Card 1']);
    expect(activeDot(second.host)).toBe(3);
  });

  it('slides the last card to the left when moving forward to the first card', async () => {
    const { fixture, host } = createCarousel(cards);
    host.querySelectorAll<HTMLButtonElement>('.dot')[3].click();
    fixture.detectChanges();
    expect(visibleTitles(host)).toEqual(['Card 4']);

    host.querySelector<HTMLButtonElement>('.right')!.click();
    const [animation] = host.querySelector('.track')!.getAnimations();
    const [start, end] = (animation.effect as KeyframeEffect).getKeyframes();
    expect(new DOMMatrix(String(end['transform'])).m41).toBeLessThan(new DOMMatrix(String(start['transform'])).m41);
    expect(visibleTitles(host)).toEqual(['Card 4']);
    await expect.poll(() => visibleTitles(host)).toEqual(['Card 1']);
    expect(activeDot(host)).toBe(0);
  });

  it('does not show navigation controls if there are no cards', () => {
    const { host } = createCarousel([]);
    expect(host.querySelector('.bottom')).toBeNull();
  });
});
