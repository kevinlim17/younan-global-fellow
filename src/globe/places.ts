import ORGS from '../../data/organizations.json';
import { BORDERS, borderCentre } from './land.ts';
import type { Arc, LatLon, Org, Place, Scope, ShownPlace } from './types.ts';

const SCOPES: [Scope, string][] = [
  ['all', 'All'],
  ['national', 'National'],
  ['regional', 'Regional'],
  ['diaspora', 'Diaspora'],
];

/** Pin position per place: [lat, lon, nudge x px, nudge y px]. Key = ISO code, or country.en when the code is null. */
const PLACE_POS: Record<string, [number, number, number?, number?]> = {
  KR: [36.4, 127.9],
  JP: [36.5, 138.5],
  TW: [23.7, 121],
  MN: [46.8, 103.1],
  TH: [15.5, 101],
  PH: [12.5, 122],
  ID: [-2.5, 118],
  MY: [4.2, 101.9, -6, -6],
  SG: [1.35, 103.8, 8, 10],
  MM: [21, 96],
  IN: [22.5, 79],
  BD: [23.7, 90.3, 0, 8],
  PK: [30, 69.5],
  NP: [28.4, 84.1],
  LK: [7.8, 80.7],
  BT: [27.4, 90.4, 2, -6],
  KG: [41.4, 74.7],
  HK: [22.3, 114.2, -6, 6],
  Tibet: [32.5, 88, 0, -6],
  'Southeast Asia': [7, 112],
};

/** Where a diaspora organization works from. Other codes fall back to the middle of the country. */
const BASE_POS: Record<string, LatLon> = {
  US: [38.9, -77],
  GB: [51.5, -0.1],
  CA: [45.4, -75.7],
  AU: [-35.3, 149.1],
  DE: [52.5, 13.4],
  FR: [48.9, 2.3],
  NL: [52.4, 4.9],
  JP: [35.7, 139.7],
  KR: [37.6, 127],
  TW: [25, 121.5],
  TH: [13.8, 100.5],
};

/** Member countries of a regional place: hovering any of them lights the whole region. */
const REGION_MEMBERS: Record<string, string[]> = {
  'Southeast Asia': ['BN', 'KH', 'ID', 'LA', 'MY', 'MM', 'PH', 'SG', 'TH', 'TL', 'VN'], // ASEAN
};

export const isRegion = (place: Place) => place.key in REGION_MEMBERS;

/** Organizations grouped by country or region. Runs at build time too, where a missing position only warns. */
function buildPlaces(): Place[] {
  const groups = new Map<string, Org[]>();
  for (const org of ORGS) {
    const key = org.country.code || org.country.en;
    groups.set(key, [...(groups.get(key) ?? []), org]);
  }

  return [...groups].flatMap(([key, orgs]) => {
    const { code, en } = orgs[0].country;
    const position = PLACE_POS[key] ?? borderCentre(code);
    if (!position) {
      console.warn(`[network] No globe position for "${key}"; skipping ${orgs.length} organization(s). Add it to PLACE_POS.`);
      return [];
    }
    const [lat, lon, nudgeX = 0, nudgeY = 0] = position;
    const codes = (REGION_MEMBERS[key] ?? (code ? [code] : [])).filter((member) => BORDERS[member]);
    return [{ key, code, en, orgs, codes, lat, lon, nudge: [nudgeX, nudgeY] }];
  });
}

const PLACES = buildPlaces();

/** Places with at least one organization in the scope. */
export function placesInScope(scope: Scope): ShownPlace[] {
  return PLACES.map((place) => ({
    ...place,
    shown: scope === 'all' ? place.orgs : place.orgs.filter((org) => org.scope === scope),
  })).filter((place) => place.shown.length > 0);
}

/** Filter options with how many organizations each has; empty scopes are left out. */
export const SCOPE_OPTIONS = SCOPES.map(([scope, label]) => ({
  scope,
  label,
  count: scope === 'all' ? ORGS.length : ORGS.filter((org) => org.scope === scope).length,
})).filter((option) => option.count > 0);

export const scopeLabel = (scope: string) => SCOPES.find(([key]) => key === scope)?.[1] ?? scope;

/** Regional and diaspora places get a dashed pin. */
export const hasNoNationalOrgs = (place: ShownPlace) => place.shown.every((org) => org.scope !== 'national');

export function basePosition(org: Org): LatLon | null {
  return org.base && (BASE_POS[org.base.code] ?? borderCentre(org.base.code));
}

/** Lines from home base to place, for those of the organizations that work from abroad. */
export function arcsTo(place: Place, orgs: Org[]): Arc[] {
  return orgs.flatMap((org) => {
    const from = basePosition(org);
    return from && org.base ? [{ from, to: [place.lat, place.lon], base: org.base.en }] : [];
  });
}
