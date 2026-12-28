export function mixPhotos(photoCount: number): number[] {
  const order = shuffle(Array.from({ length: photoCount }, (_, index) => index + 1));
  return order.some((photo, position) => wereTakenInARow(photo, order[(position + 1) % photoCount])) ? mixPhotos(photoCount) : order;
}

function wereTakenInARow(photo: number, nextPhoto: number): boolean {
  return Math.abs(photo - nextPhoto) === 1;
}

function shuffle(photos: number[]): number[] {
  return photos
    .map((photo) => ({ photo, rank: Math.random() }))
    .sort((a, b) => a.rank - b.rank)
    .map(({ photo }) => photo);
}
