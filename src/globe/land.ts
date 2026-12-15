import GEO from './geo.ts';
import type { DotGrid } from './geo.ts';
import { RAD, toSpherePoint } from './math.ts';
import type { Border, DotLayer, LatLon, SpherePoint } from './types.ts';

/**
 * Decode a dot grid from geo.ts: one bit per point, in rows of equal-area spacing.
 * tools/build-land.ts writes the bits, so both must walk the grid the same way.
 */
function decodeGrid(grid: DotGrid): SpherePoint[] {
  const bytes = atob(grid.land);
  const dots: SpherePoint[] = [];
  let bit = 0;
  for (let row = 0; row < grid.rows; row++) {
    const lat = grid.lat0 + row * grid.step;
    const columns = Math.max(1, Math.round((360 * Math.cos(lat * RAD)) / grid.step));
    for (let column = 0; column < columns; column++, bit++) {
      const isLand = bytes.charCodeAt(bit >> 3) & (1 << (bit & 7));
      if (isLand) dots.push(toSpherePoint(lat, -180 + ((column + 0.5) * 360) / columns));
    }
  }
  return dots;
}

/** Dot size relative to the 1.8° grid the design was drawn for, so a denser grid doesn't merge into blobs. */
const dotScale = (grid: DotGrid) => Math.sqrt(grid.step / 1.8);

/** Land dots: Asia dense and strong, the other continents faint behind it. */
export const buildDotLayers = (): DotLayer[] => [
  { points: decodeGrid(GEO.world), scale: dotScale(GEO.world), rimOpacity: 0.1, centreOpacity: 0.3 },
  { points: decodeGrid(GEO.asia), scale: dotScale(GEO.asia), rimOpacity: 0.35, centreOpacity: 0.95 },
];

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
