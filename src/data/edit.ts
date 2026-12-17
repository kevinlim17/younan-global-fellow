import { COUNTRIES } from './countries.ts';
import type { Org } from './types.ts';

/** The exact text of data/organizations.json. */
export const serialize = (orgs: Org[]) => JSON.stringify(orgs, null, 2) + '\n';

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** A slug from the main name that no other organization has. */
export function slugFor({ id, name }: Org, orgs: Org[]) {
  const slug = slugify(name.primary) || `org-${id}`;
  const taken = new Set(orgs.filter((org) => org.id !== id).map((org) => org.slug));
  let free = slug;
  for (let n = 2; taken.has(free); n++) free = `${slug}-${n}`;
  return free;
}

/** An empty organization. Ids of published organizations are not reused, even after a deletion. */
export function newOrg(orgs: Org[], published: Org[]): Org {
  const id = Math.max(0, ...[...orgs, ...published].map((org) => org.id)) + 1;
  return {
    id,
    slug: `org-${id}`,
    scope: 'national',
    country: COUNTRIES[0],
    base: null,
    name: { primary: '', secondary: null, secondaryLang: null },
    aliases: [],
    representatives: { status: 'unknown', people: [], note: null },
    links: { website: null, instagram: null, facebook: null, x: null, others: [] },
    linkNote: null,
    contacts: [],
    contactNote: null,
    type: { ko: null, en: null },
    themes: { ko: [], en: [] },
    activities: { ko: null, en: null },
    review: [],
  };
}

type Node = Record<string, unknown>;

/** Reads a value by path, e.g. "contacts.0.value". */
export const getAt = (org: Org, path: string) => path.split('.').reduce<unknown>((node, key) => (node as Node)[key], org);

/** A copy of the organization with the value at the path replaced. */
export function setAt(org: Org, path: string, value: unknown): Org {
  const copy = structuredClone(org);
  const keys = path.split('.');
  const last = keys.pop()!;
  const parent = keys.reduce<unknown>((node, key) => (node as Node)[key], copy) as Node;
  parent[last] = value;
  return copy;
}
