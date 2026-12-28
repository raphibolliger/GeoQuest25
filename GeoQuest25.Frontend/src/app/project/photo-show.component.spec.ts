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
    expect(shown[0]).toBe('photos/01.webp');
    expect(shown.at(-1)).toBe('photos/01.webp');
  });

  it('waits until the next photo is loaded', () => {
    waitForNextPhoto();
    expect(shownPhoto()).toBe('photos/01.webp');
    showNextPhoto();
    expect(shownPhoto()).toBe('photos/02.webp');
  });

  it('can be paused', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    button.click();
    fixture.detectChanges();
    expect(button.getAttribute('aria-label')).toBe('Fotos abspielen');
    showNextPhoto();
    expect(shownPhoto()).toBe('photos/01.webp');
    button.click();
    fixture.detectChanges();
    waitForNextPhoto();
    expect(shownPhoto()).toBe('photos/02.webp');
  });
});
