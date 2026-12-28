import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RoutesImageComponent } from './routes-image.component';

async function render(response: Response): Promise<ComponentFixture<RoutesImageComponent>> {
  document.documentElement.lang = 'de';
  vi.stubGlobal('fetch', () => Promise.resolve(response));
  const fixture = TestBed.createComponent(RoutesImageComponent);
  await fixture.whenStable();
  return fixture;
}

describe('RoutesImageComponent', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('offers the published picture with its date', async () => {
    const { nativeElement } = await render(new Response(null, { headers: { 'Content-Type': 'image/jpeg', 'Last-Modified': 'Sun, 27 Dec 2026 10:28:12 GMT' } }));
    expect(nativeElement.querySelector('button').textContent).toContain('Alle Routen');
    expect(nativeElement.querySelector('figcaption').textContent).toContain('Alle aufgezeichneten Routen, Stand 27. Dezember 2026');
  });

  it('offers nothing without a published picture', async () => {
    const { nativeElement } = await render(new Response(null, { status: 404 }));
    expect(nativeElement.querySelector('button')).toBeNull();
  });
});
