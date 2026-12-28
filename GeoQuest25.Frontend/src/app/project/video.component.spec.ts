import { TestBed } from '@angular/core/testing';
import { germanProjectTexts } from './project-texts.de';
import { VideoComponent } from './video.component';

describe('VideoComponent', () => {
  it('connects to YouTube only after a click', async () => {
    const fixture = TestBed.createComponent(VideoComponent);
    fixture.componentRef.setInput('texts', germanProjectTexts.video);
    fixture.componentRef.setInput('youTubeId', 'example-id');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('iframe').src).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/example-id\?/);
  });
});
