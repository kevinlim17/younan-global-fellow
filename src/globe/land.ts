import GEO from './geo.ts';
import { RAD, toSpherePoint } from './math.ts';
import type { Border, LatLon, SpherePoint } from './types.ts';

/**
 * Land dots, decoded from geo.ts: one bit per grid point, in rows of equal-area spacing.
 * tools/build-land.ts writes the bits, so both must walk the grid the same way.
 */
export function buildDots(): SpherePoint[] {
  const bytes = atob(GEO.land);
  const dots: SpherePoint[] = [];
  let bit = 0;
  for (let row = 0; row < GEO.rows; row++) {
    const lat = GEO.lat0 + row * GEO.step;
    const columns = Math.max(1, Math.round((360 * Math.cos(lat * RAD)) / GEO.step));
    for (let column = 0; column < columns; column++, bit++) {
      const isLand = bytes.charCodeAt(bit >> 3) & (1 << (bit & 7));
      if (isLand) dots.push(toSpherePoint(lat, -180 + ((column + 0.5) * 360) / columns));
    }
  }
  return dots;
}

/** Dot size relative to the 1.8° grid the design was drawn for, so a denser grid doesn't merge into blobs. */
export const DOT_SCALE = Math.sqrt(GEO.step / 1.8);

function toBorder(rings: number[][]): Border {
  const points: SpherePoint[][] = [];
  const box: Border['box'] = [180, -180, 90, -90];
  for (const ring of rings) {
    const line: SpherePoint[] = [];
    for (let i = 0; i < ring.length; i += 2) {
      const [lon, lat] = [ring[i], ring[i + 1]];
      line.push(toSpherePoint(lat, lon));
      box[0] = Math.min(box[0], lon);
      box[1] = Math.max(box[1], lon);
      box[2] = Math.min(box[2], lat);
      box[3] = Math.max(box[3], lat);
    }
    points.push(line);
  }
  return { rings, points, box };
}

/** Country borders by ISO code. */
export const BORDERS: Record<string, Border> = Object.fromEntries(
  Object.entries(GEO.borders).map(([code, rings]) => [code, toBorder(rings)]),
);

/** Middle of a country's bounding box, if its borders are known. */
export function borderCentre(code: string | null): LatLon | null {
  const border = code ? BORDERS[code] : undefined;
  if (!border) return null;
  const [minLon, maxLon, minLat, maxLat] = border.box;
  return [(minLat + maxLat) / 2, (minLon + maxLon) / 2];
}

/** Whether a country contains the point (even-odd ray casting, so holes and islands work). */
export function countryContains(code: string, [lat, lon]: LatLon): boolean {
  const border = BORDERS[code];
  if (!border) return false;
  const [minLon, maxLon, minLat, maxLat] = border.box;
  if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat) return false;

  let inside = false;
  for (const ring of border.rings) {
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const [xi, yi, xj, yj] = [ring[i], ring[i + 1], ring[j], ring[j + 1]];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}
