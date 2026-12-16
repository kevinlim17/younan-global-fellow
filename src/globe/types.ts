import type ORGS from '../../data/organizations.json';

export type Org = (typeof ORGS)[number];
export type Scope = 'all' | 'national' | 'regional' | 'diaspora';

/** [latitude, longitude] in degrees. */
export type LatLon = [number, number];
/** A point on the sphere as [sin φ, cos φ, λ] (λ in radians), ready for projection. */
export type SpherePoint = [number, number, number];

/** Land dots drawn alike. Opacity runs from the rim of the globe to its centre. */
export interface DotLayer {
  points: SpherePoint[];
  scale: number;
  rimOpacity: number;
  centreOpacity: number;
}

export interface Border {
  /** Flat [lon, lat, lon, lat, …] rings in degrees, for hit tests. */
  rings: number[][];
  /** The same rings as sphere points, for drawing. */
  points: SpherePoint[][];
  /** [min lon, max lon, min lat, max lat] */
  box: [number, number, number, number];
}

/** A country or region with the organizations working there. */
export interface Place {
  /** ISO code, or the English name for places without one. */
  key: string;
  code: string | null;
  en: string;
  ko: string;
  orgs: Org[];
  /** Countries whose borders light up with this place. */
  codes: string[];
  lat: number;
  lon: number;
  /** Pin offset in px, to keep neighbouring pins apart. */
  nudge: [number, number];
}

/** A place under the current scope filter; `shown` holds the organizations that match. */
export type ShownPlace = Place & { shown: Org[] };

/** Line from a diaspora organization's home base to the place it works for. */
export interface Arc {
  from: LatLon;
  to: LatLon;
  base: NonNullable<Org['base']>;
}

/** How the globe currently faces the viewer (angles in radians). */
export interface View {
  rot: number;
  tilt: number;
  zoom: number;
}
