import { mixPhotos } from './photo-order';

describe('mixPhotos', () => {
  const photoCount = 23;
  const orders = Array.from({ length: 200 }, () => mixPhotos(photoCount));

  it('contains every photo once', () => {
    const allPhotos = Array.from({ length: photoCount }, (_, index) => index + 1);
    orders.forEach((order) => expect([...order].sort((a, b) => a - b)).toEqual(allPhotos));
  });

  it('never shows two photos in a row that were taken in a row, not even when it starts again', () => {
    orders.forEach((order) => order.forEach((photo, position) => expect(Math.abs(photo - order[(position + 1) % photoCount])).not.toBe(1)));
  });

  it('mixes anew every time', () => {
    expect(new Set(orders.map(String)).size).toBe(orders.length);
  });
});
