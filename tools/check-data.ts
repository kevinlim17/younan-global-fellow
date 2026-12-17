// Checks data/organizations.json with the same rules as the data page; `npm run build` runs it first.
// Run: npm run check:data
import { readFileSync } from 'node:fs';
import type { Org } from '../src/data/types.ts';
import { findProblems } from '../src/data/validate.ts';

const orgs = JSON.parse(readFileSync(new URL('../data/organizations.json', import.meta.url), 'utf8')) as Org[];
const problems = findProblems(orgs);
if (!orgs.length || problems.length) {
  console.error(`✗ data/organizations.json: ${orgs.length ? `${problems.length} problem(s)` : 'no organizations'}`);
  for (const { id, path, kind } of problems) console.error(`  No ${id} (${orgs.find((org) => org.id === id)?.name.primary}) ${path}: ${kind}`);
  process.exit(1);
}
console.log(`✓ data/organizations.json: ${orgs.length} organizations`);
