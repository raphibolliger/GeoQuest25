import { ComponentFixture, TestBed } from '@angular/core/testing';
import { millisecondsPerPhoto, photoCount, PhotoShowComponent } from './photo-show.component';
import { germanProjectTexts } from './project-texts.de';

describe('PhotoShowComponent', () => {
  let fixture: ComponentFixture<PhotoShowComponent>;

  const slides = () => [...fixture.nativeElement.querySelectorAll('.transition-opacity')] as HTMLElement[];
  const shownPhoto = () =>
    slides()
      .filter((slide) => !slide.classList.contains('opacity-0'))
      .at(-1)
      ?.querySelector('img')
      ?.getAttribute('src');
  const button = (label: string): HTMLButtonElement => fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
  const click = (label: string) => {
    button(label).click();
    fixture.detectChanges();
  };
  const finishLoading = () => slides().forEach((slide) => slide.querySelector('img:last-child')?.dispatchEvent(new Event('load')));
  const waitForNextPhoto = () => {
    vi.advanceTimersByTime(millisecondsPerPhoto);
    fixture.detectChanges();
  };
  const showNextPhoto = () => {
    finishLoading();
    fixture.detectChanges();
    waitForNextPhoto();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    fixture = TestBed.createComponent(PhotoShowComponent);
    fixture.componentRef.setInput('texts', germanProjectTexts.photos);
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  it('shows all photos one after the other and starts again', () => {
    const shown = Array.from({ length: photoCount + 1 }, () => {
      const photo = shownPhoto();
      showNextPhoto();
      return photo;
    });
    expect(new Set(shown).size).toBe(photoCount);
    expect(shown.at(-1)).toBe(shown[0]);
  });

  it('waits until the next photo is loaded', () => {
    const firstPhoto = shownPhoto();
    waitForNextPhoto();
    expect(shownPhoto()).toBe(firstPhoto);
    showNextPhoto();
    expect(shownPhoto()).not.toBe(firstPhoto);
  });

  it('can be paused', () => {
    const firstPhoto = shownPhoto();
    click('Fotos anhalten');
    showNextPhoto();
    expect(shownPhoto()).toBe(firstPhoto);
    click('Fotos abspielen');
    waitForNextPhoto();
    expect(shownPhoto()).not.toBe(firstPhoto);
  });

  it('can be moved forward and back by hand, also while it is paused', () => {
    click('Fotos anhalten');
    const firstPhoto = shownPhoto();
    click('Nächstes Foto');
    const secondPhoto = shownPhoto();
    expect(secondPhoto).not.toBe(firstPhoto);
    click('Vorheriges Foto');
    expect(shownPhoto()).toBe(firstPhoto);
    click('Nächstes Foto');
    expect(shownPhoto()).toBe(secondPhoto);
  });

  it('goes back through all photos from the first one', () => {
    const shown = Array.from({ length: photoCount + 1 }, () => {
      const photo = shownPhoto();
      click('Vorheriges Foto');
      return photo;
    });
    expect(new Set(shown).size).toBe(photoCount);
    expect(shown.at(-1)).toBe(shown[0]);
  });

  it('shows a photo chosen by hand for the full time', () => {
    finishLoading();
    fixture.detectChanges();
    vi.advanceTimersByTime(millisecondsPerPhoto - 1000);
    click('Nächstes Foto');
    finishLoading();
    fixture.detectChanges();
    const chosenPhoto = shownPhoto();
    vi.advanceTimersByTime(millisecondsPerPhoto - 1000);
    fixture.detectChanges();
    expect(shownPhoto()).toBe(chosenPhoto);
    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    expect(shownPhoto()).not.toBe(chosenPhoto);
  });

  it('loads the photo before the first one only after a photo is there', () => {
    expect(slides()).toHaveLength(2);
    finishLoading();
    fixture.detectChanges();
    expect(slides()).toHaveLength(3);
  });
});
