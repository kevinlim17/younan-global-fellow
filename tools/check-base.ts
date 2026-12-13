// Builds the site under a subpath (like https://<owner>.github.io/<repo>/) and checks that every
// local URL in the output starts with that base and points at a file that exists.
// Run: npm run check:base
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = '/test-base/';
const OUT = 'dist-test-base';

const env: NodeJS.ProcessEnv = { ...process.env, BASE_PATH: BASE };
delete env.SITE_DOMAIN; // a custom domain would force base '/'
execFileSync('npx', ['astro', 'build', '--outDir', OUT], { env, stdio: 'inherit' });

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
const patterns: Record<string, RegExp> = {
  html: /\b(?:src|href|srcset|component-url|renderer-url|before-hydration-url)="([^"]+)"/g,
  css: /url\(\s*['"]?([^'")]+)['"]?\s*\)/g,
  js: /["'`](\/[^"'`\s]+\.(?:js|css|png|webp|svg|ttf|woff2?|json))["'`]/g
};
const bad: string[] = [];
let checked = 0;
for (const f of files(OUT)) {
  const kind = f.split('.').pop() ?? '';
  if (!patterns[kind]) continue;
  for (const [, raw] of readFileSync(f, 'utf8').matchAll(patterns[kind])) {
    for (const url of raw.split(',').map((s: string) => s.trim().split(/\s+/)[0])) {
      if (!url.startsWith('/') || url.startsWith('//')) continue; // external, relative, #, mailto:
      checked++;
      if (!url.startsWith(BASE)) { bad.push(`${f}: ${url} (missing ${BASE})`); continue; }
      const path = join(OUT, decodeURI(url.slice(BASE.length).split(/[?#]/)[0]));
      if (!existsSync(path)) bad.push(`${f}: ${url} (no such file in ${OUT})`);
    }
  }
}
if (!checked) bad.push('no local URLs found: the scan patterns are wrong');
if (bad.length) {
  console.error(`\n✗ ${bad.length} URL(s) break under ${BASE}:\n  ` + bad.join('\n  '));
  process.exit(1);
}
console.log(`\n✓ ${checked} local URLs in ${OUT}/ all start with ${BASE} and resolve.`);
