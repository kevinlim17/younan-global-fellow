// Run: npm test
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { newOrg, serialize, setAt, slugFor } from '../src/data/edit.ts';
import { hashPassword, isPassword } from '../src/data/password.ts';
import type { Org } from '../src/data/types.ts';
import { findProblems } from '../src/data/validate.ts';

const text = readFileSync(new URL('../data/organizations.json', import.meta.url), 'utf8');
const orgs = JSON.parse(text) as Org[];
const sample = { ...newOrg(orgs, orgs), name: { primary: 'Sample', secondary: null, secondaryLang: null } };

test('an unedited export is the same file', () => assert.equal(serialize(orgs), text));

test('a new organization has the keys of the others, in their order', () => assert.deepEqual(Object.keys(sample), Object.keys(orgs[0])));

test('ids of deleted organizations are not reused, and slugs stay unique', () => {
  assert.equal(newOrg(orgs.slice(0, 5), orgs).id, sample.id);
  const twin = setAt(sample, 'name.primary', orgs[0].name.primary);
  assert.equal(slugFor(twin, [...orgs, twin]), `${orgs[0].slug}-2`);
  assert.equal(slugFor(setAt(sample, 'name.primary', '유난'), orgs), `org-${sample.id}`);
});

test('each kind of mistake is found where it is', () => {
  assert.deepEqual(findProblems([...orgs, sample]), []);
  const cases: [string, unknown, string, string][] = [
    ['name.primary', ' ', 'name.primary', 'required'],
    ['id', 1, 'id', 'duplicate'],
    ['slug', orgs[0].slug, 'slug', 'duplicate'],
    ['contacts', [{ type: 'email', value: 'a@b', label: null, note: null }], 'contacts.0.value', 'email'],
    ['contacts', [{ type: 'form', value: 'example.org', label: null, note: null }], 'contacts.0.value', 'url'],
    ['links.website', 'javascript:alert(1)', 'links.website', 'url'],
    ['links.others', [{ url: '', label: null }], 'links.others.0.url', 'url'],
    ['type.en', '비영리', 'type.en', 'hangul'],
    ['themes.en', ['Democracy', '민주주의'], 'themes.en', 'hangul'],
    ['activities.en', '활동', 'activities.en', 'hangul'],
    ['scope', 'diaspora', 'base', 'base'],
    ['country', { code: 'XX', ko: '', en: '' }, 'country', 'choice'],
  ];
  for (const [path, value, at, kind] of cases) {
    const found = findProblems([...orgs, setAt(sample, path, value)]).at(-1);
    assert.deepEqual([found?.path, found?.kind], [at, kind], path);
  }
});

test('only the right password matches', async () => {
  const stored = await hashPassword('비밀번호 for a test', 1000);
  assert.ok(await isPassword('비밀번호 for a test'.normalize('NFD'), stored));
  assert.ok(!(await isPassword('something else', stored)));
  assert.ok(!(await isPassword('', { salt: '', hash: '', iterations: 1000 })));
});
