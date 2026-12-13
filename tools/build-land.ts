// Regenerates the land dots in src/components/geo.ts from Natural Earth 1:50m (via world-atlas).
// Rows of equal-area spacing, `step` degrees apart; one bit per grid point, set when the point is on land.
// The decoder is buildDots() in src/components/Network.tsx: keep the grid formula below in step with it.
// Run: node tools/build-land.ts [step]     (default 1.8; smaller = denser)
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { geoContains } from 'd3-geo';
import type { Topology, GeometryCollection } from 'topojson-specification';

const FILE = 'src/components/geo.ts';
const step = Number(process.argv[2] ?? 1.8);
if (!(step >= 0.5 && step <= 5)) throw new Error(`step must be between 0.5 and 5, got ${process.argv[2]}`);

const topo = JSON.parse(readFileSync('node_modules/world-atlas/land-50m.json', 'utf8')) as Topology<{ land: GeometryCollection }>;
const land = feature(topo, topo.objects.land);

const D = Math.PI / 180, lat0 = -84, rows = Math.floor((84 - lat0) / step + 1e-9) + 1;
const bits: number[] = [];
for (let i = 0; i < rows; i++) {
  const lat = lat0 + i * step, n = Math.max(1, Math.round(360 * Math.cos(lat * D) / step));
  for (let k = 0; k < n; k++) bits.push(geoContains(land, [-180 + (k + 0.5) * 360 / n, lat]) ? 1 : 0);
}
const bytes = new Uint8Array(Math.ceil(bits.length / 8));
bits.forEach((b, i) => { if (b) bytes[i >> 3] |= 1 << (i & 7); });
const b64 = Buffer.from(bytes).toString('base64');

const src = readFileSync(FILE, 'utf8');
const head = /"step":[\d.]+,"lat0":-?[\d.]+,"rows":\d+,"land":"[^"]*"/;
if (!head.test(src)) throw new Error(`land fields not found in ${FILE}`);
writeFileSync(FILE, src.replace(head, `"step":${step},"lat0":${lat0},"rows":${rows},"land":"${b64}"`));
console.log(`${FILE}: step ${step}°, ${rows} rows, ${bits.filter(Boolean).length} land dots of ${bits.length} points`);
