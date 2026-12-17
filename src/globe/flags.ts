// Import this from .astro files only: it runs at build time, so the page gets just the flags it needs.
import * as SVGS from 'country-flag-icons/string/3x2';
import { COUNTRIES } from '../data/countries.ts';

const svgs: Record<string, string> = { ...SVGS };

/** Flat flags as data URIs, by ISO code, for the places on the globe. Regions and Tibet have none. */
export const flags: Record<string, string> = {};
for (const { code } of COUNTRIES) {
  const svg = code && svgs[code];
  if (svg) flags[code] = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
