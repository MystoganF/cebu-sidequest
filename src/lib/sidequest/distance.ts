export interface GeoPoint {
  lat: number;
  lng: number;
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const earthRadiusKm = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const clamped = Math.min(1, a);
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(clamped), Math.sqrt(1 - clamped));
}

export function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round(km * 1000))} m`;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

export function requestUserLocation(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('Location is not supported in this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(
            new Error(
              'Location permission was denied. Enable it to sort by Near Me.'
            )
          );
          return;
        }
        if (error.code === error.TIMEOUT) {
          reject(
            new Error(
              'Location lookup timed out. Try again with GPS or Wi-Fi on.'
            )
          );
          return;
        }
        reject(
          new Error('Could not determine your current location right now.')
        );
      },
      {
        enableHighAccuracy: false,
        timeout: 10_000,
        maximumAge: 120_000,
      }
    );
  });
}