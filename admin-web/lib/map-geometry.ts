export type MapPoint = { latitude: number; longitude: number };
export const TEHRAN: MapPoint = { latitude: 35.7219, longitude: 51.3347 };
export const MIN_ZOOM = 2;
export const MAX_ZOOM = 18;
const LIMIT = 85.05112878;
export const clampZoom = (zoom: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));

// Web Mercator / OpenStreetMap's 256px tile grid.
export function project(point: MapPoint, zoom: number) {
  const size = 256 * 2 ** zoom;
  const latitude = Math.max(-LIMIT, Math.min(LIMIT, point.latitude)) * Math.PI / 180;
  return { x: (point.longitude + 180) / 360 * size, y: (1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2 * size };
}

export function unproject(x: number, y: number, zoom: number): MapPoint {
  const size = 256 * 2 ** zoom;
  const wrappedX = ((x % size) + size) % size;
  const clampedY = Math.max(0, Math.min(size, y));
  return { longitude: wrappedX / size * 360 - 180, latitude: Math.atan(Math.sinh(Math.PI * (1 - 2 * clampedY / size))) * 180 / Math.PI };
}

export function screenPosition(point: MapPoint, center: MapPoint, zoom: number, width: number, height: number) {
  const p = project(point, zoom), c = project(center, zoom), size = 256 * 2 ** zoom;
  let dx = p.x - c.x;
  if (dx > size / 2) dx -= size;
  if (dx < -size / 2) dx += size;
  return { x: dx + width / 2, y: p.y - c.y + height / 2 };
}

export function fitPoints(points: readonly MapPoint[], width: number, height: number) {
  if (!points.length) return { ...TEHRAN, zoom: 11 };
  const pixels = points.map(point => project(point, 0));
  const minX = Math.min(...pixels.map(p => p.x)), maxX = Math.max(...pixels.map(p => p.x));
  const minY = Math.min(...pixels.map(p => p.y)), maxY = Math.max(...pixels.map(p => p.y));
  const scale = Math.min(Math.max(64, width - 100) / Math.max(.001, maxX - minX), Math.max(64, height - 110) / Math.max(.001, maxY - minY));
  return { ...unproject((minX + maxX) / 2, (minY + maxY) / 2, 0), zoom: Math.min(15, clampZoom(Math.floor(Math.log2(scale)))) };
}

export function coordinate(value: string) {
  const normalized = value.trim().replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/٫/g, '.');
  return normalized === '' ? Number.NaN : Number(normalized);
}

export function validPoint(latitude: number, longitude: number) {
  return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}
