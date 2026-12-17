import type { Org } from './types.ts';
import data from '../../data/organizations.json';

/** The published organizations. `npm run build` checks the file first (tools/check-data.ts). */
export const ORGS = data as unknown as Org[];
