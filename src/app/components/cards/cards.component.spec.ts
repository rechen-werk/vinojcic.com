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

  it('updates only its own selection and keeps the selected dot aligned on resize', async () => {
    const first = createCarousel(cards);
    const second = createCarousel(cards);
    const activeDot = (host: HTMLElement) => [...host.querySelectorAll('.dot')].indexOf(host.querySelector('.active')!);

    second.host.querySelector<HTMLButtonElement>('.left')!.click();
    second.fixture.detectChanges();
    expect(activeDot(first.host)).toBe(0);
    expect(activeDot(second.host)).toBe(3);

    second.host.style.width = '624px';
    await expect
      .poll(() => {
        second.fixture.detectChanges();
        return second.host.querySelectorAll('card').length;
      })
      .toBe(2);
    expect(activeDot(second.host)).toBe(2);
    expect(second.host.querySelector('card')?.textContent).toContain('Card 3');
  });

  it('does not show navigation controls if there are no cards', () => {
    const { host } = createCarousel([]);
    expect(host.querySelector('.bottom')).toBeNull();
  });
});
