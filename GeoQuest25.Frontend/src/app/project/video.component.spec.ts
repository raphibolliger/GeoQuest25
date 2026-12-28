import { ComponentFixture, TestBed } from '@angular/core/testing';
import { germanProjectTexts } from './project-texts.de';
import { VideoComponent } from './video.component';

async function render(youTubeId: string | undefined): Promise<ComponentFixture<VideoComponent>> {
  const fixture = TestBed.createComponent(VideoComponent);
  fixture.componentRef.setInput('texts', germanProjectTexts.video);
  fixture.componentRef.setInput('youTubeId', youTubeId);
  await fixture.whenStable();
  return fixture;
}

describe('VideoComponent', () => {
  it('announces the video as long as there is none', async () => {
    const { nativeElement } = await render(undefined);
    expect(nativeElement.textContent).toContain('Das Video folgt in Kürze');
    expect(nativeElement.querySelector('button')).toBeNull();
  });

  it('connects to YouTube only after a click', async () => {
    const fixture = await render('example-id');
    expect(fixture.nativeElement.querySelector('iframe')).toBeNull();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('iframe').src).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/example-id\?/);
  });
});
