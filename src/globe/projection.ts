// Orthographic projection: the globe as seen from far away.
import { countryContains } from './land.ts';
import { RAD } from './math.ts';
import { isRegion } from './places.ts';
import type { LatLon, ShownPlace, View } from './types.ts';

/** A spot on the globe's box, in percent. `depth` is 1 at the centre of the disc and 0 at its rim. */
export interface DiscPosition {
  x: number;
  y: number;
  depth: number;
}

/** Where a point appears on the globe, or null when it is on the far side or zoomed out of the disc. */
export function projectToDisc([lat, lon]: LatLon, view: View): DiscPosition | null {
  const phi = lat * RAD;
  const lambda = lon * RAD - view.rot;
  const sinTilt = Math.sin(view.tilt);
  const cosTilt = Math.cos(view.tilt);

  const depth = Math.sin(phi) * sinTilt + Math.cos(phi) * cosTilt * Math.cos(lambda);
  if (depth < 0.06) return null;

  const radius = 49 * view.zoom;
  const dx = radius * Math.cos(phi) * Math.sin(lambda);
  const dy = radius * (cosTilt * Math.sin(phi) - sinTilt * Math.cos(phi) * Math.cos(lambda));
  return Math.hypot(dx, dy) > 48 ? null : { x: 50 + dx, y: 50 - dy, depth };
}

/** The point on the globe under the pointer, or null outside the disc. */
function pointAt(globe: HTMLElement, clientX: number, clientY: number, view: View): LatLon | null {
  const rect = globe.getBoundingClientRect();
  const radius = (rect.width / 2 - 3) * view.zoom;
  const x = (clientX - rect.left - rect.width / 2) / radius;
  const y = -(clientY - rect.top - rect.height / 2) / radius;
  const rho = Math.hypot(x, y);
  if (rho * view.zoom >= 1) return null;

  const sinTilt = Math.sin(view.tilt);
  const cosTilt = Math.cos(view.tilt);
  const cosC = Math.cos(Math.asin(rho));
  const lat = Math.asin(cosC * sinTilt + y * cosTilt) / RAD;
  const lon = (view.rot + Math.atan2(x, cosC * cosTilt - y * sinTilt)) / RAD;
  return [lat, ((lon + 540) % 360) - 180];
}

/** The place under the pointer. A country's own place wins over the region it belongs to (Vietnam → Southeast Asia). */
export function placeAt(places: ShownPlace[], globe: HTMLElement, clientX: number, clientY: number, view: View) {
  const point = pointAt(globe, clientX, clientY, view);
  if (!point) return null;
  const contains = (code: string) => countryContains(code, point);
  return (
    places.find((place) => !isRegion(place) && place.code && contains(place.code)) ??
    places.find((place) => isRegion(place) && place.codes.some(contains)) ??
    null
  );
}
