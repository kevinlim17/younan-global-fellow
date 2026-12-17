import { BASES, COUNTRIES } from './countries.ts';
import { CONTACT_TYPES, ORG_SCOPES, REP_STATUSES, type Country, type Org } from './types.ts';

export type ProblemKind = 'required' | 'duplicate' | 'email' | 'url' | 'hangul' | 'choice' | 'base';
/** `path` is where the value is in the organization, e.g. "contacts.0.value". */
export interface Problem {
  id: number;
  path: string;
  kind: ProblemKind;
}

const EMAIL = /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/;
const isUrl = (text: string) => /^https?:\/\/\S+$/.test(text) && URL.canParse(text);
const isIn = (list: Country[], { code, ko, en }: Country) => list.some((c) => c.code === code && c.ko === ko && c.en === en);

/** What keeps the organizations from being exported or built. */
export function findProblems(orgs: Org[]): Problem[] {
  const count = (key: 'id' | 'slug', value: unknown) => orgs.filter((org) => org[key] === value).length;

  return orgs.flatMap((org) => {
    const problems: Problem[] = [];
    const check = (isOk: boolean, path: string, kind: ProblemKind) => {
      if (!isOk) problems.push({ id: org.id, path, kind });
    };
    const hasText = (text: string, path: string) => check(text.trim() !== '', path, 'required');
    const hasUrl = (text: string | null, path: string) => check(text === null || isUrl(text), path, 'url');

    check(Number.isInteger(org.id) && org.id > 0, 'id', 'required');
    check(count('id', org.id) === 1, 'id', 'duplicate');
    hasText(org.slug, 'slug');
    check(count('slug', org.slug) === 1, 'slug', 'duplicate');
    hasText(org.name.primary, 'name.primary');

    check(ORG_SCOPES.includes(org.scope), 'scope', 'choice');
    check(isIn(COUNTRIES, org.country), 'country', 'choice');
    check((org.scope === 'diaspora') === (org.base !== null), 'base', 'base');
    check(org.base === null || isIn(BASES, org.base), 'base', 'choice');

    check(REP_STATUSES.includes(org.representatives.status), 'representatives.status', 'choice');
    org.representatives.people.forEach((person, i) => {
      hasText(person.name.primary, `representatives.people.${i}.name.primary`);
      hasText(person.role, `representatives.people.${i}.role`);
    });

    for (const key of ['website', 'instagram', 'facebook', 'x'] as const) hasUrl(org.links[key], `links.${key}`);
    org.links.others.forEach(({ url }, i) => hasUrl(url, `links.others.${i}.url`));
    org.contacts.forEach(({ type, value }, i) => {
      const path = `contacts.${i}.value`;
      check(CONTACT_TYPES.includes(type), `contacts.${i}.type`, 'choice');
      if (type === 'email') check(EMAIL.test(value), path, 'email');
      else if (type === 'phone') check(/\d/.test(value), path, 'required');
      else hasUrl(value, path);
    });

    for (const key of ['type', 'themes', 'activities'] as const) {
      check(!/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(String(org[key].en ?? '')), `${key}.en`, 'hangul');
    }
    return problems;
  });
}
