import { PositionProblem } from '../shared/texts';

export type LocatedPosition = { coordinates: [longitude: number, latitude: number] } | { problem: PositionProblem };

const timeoutMs = 10_000;

export function locate(): Promise<LocatedPosition> {
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ coordinates: [coords.longitude, coords.latitude] }),
      (error) => resolve({ problem: problemOf(error) }),
      { timeout: timeoutMs },
    );
  });
}

function problemOf(error: GeolocationPositionError): PositionProblem {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'denied';
    case error.TIMEOUT:
      return 'timeout';
    default:
      return 'unavailable';
  }
}
