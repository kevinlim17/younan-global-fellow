// Import this from .astro files only: it runs at build time, so the page gets just the flags it needs.
import * as SVGS from 'country-flag-icons/string/3x2';
import ORGS from '../../data/organizations.json';

const svgs: Record<string, string> = { ...SVGS };

/** Flat flags as data URIs, by ISO code, for the countries in the data. Regions and Tibet have none. */
export const flags: Record<string, string> = {};
for (const { country } of ORGS) {
  const svg = country.code && svgs[country.code];
  if (svg) flags[country.code!] = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
