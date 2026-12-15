// Regenerates the land dots in src/globe/geo.ts from Natural Earth 1:50m (via world-atlas).
// Two grids: Asia, denser because the network is there, and the rest of the world.
// Rows of equal-area spacing, `step` degrees apart; one bit per grid point, set when the point is on land.
// The decoder is decodeGrid() in src/globe/land.ts: keep the grid formula below in step with it.
// Run: npm run build:land -- [world step] [Asia step]     (defaults 1.4 and 0.95; smaller = denser)
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { geoBounds, geoContains } from 'd3-geo';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { DotGrid } from '../src/globe/geo.ts';

const FILE = 'src/globe/geo.ts';

// Names as in world-atlas. Russia counts as Europe.
const ASIA = new Set([
  // East
  'China', 'Hong Kong', 'Japan', 'Macao', 'Mongolia', 'North Korea', 'South Korea', 'Taiwan',
  // Southeast
  'Brunei', 'Cambodia', 'Indonesia', 'Laos', 'Malaysia', 'Myanmar', 'Philippines', 'Singapore', 'Thailand', 'Timor-Leste', 'Vietnam',
  // South
  'Afghanistan', 'Bangladesh', 'Bhutan', 'India', 'Iran', 'Maldives', 'Nepal', 'Pakistan', 'Siachen Glacier', 'Sri Lanka',
  // Central
  'Kazakhstan', 'Kyrgyzstan', 'Tajikistan', 'Turkmenistan', 'Uzbekistan',
  // West
  'Armenia', 'Azerbaijan', 'Bahrain', 'Cyprus', 'Georgia', 'Iraq', 'Israel', 'Jordan', 'Kuwait', 'Lebanon', 'N. Cyprus', 'Oman',
  'Palestine', 'Qatar', 'Saudi Arabia', 'Syria', 'Turkey', 'United Arab Emirates', 'Yemen',
]);

const topo = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8')) as Topology<{
  countries: GeometryCollection<{ name: string }>;
}>;
const countries = feature(topo, topo.objects.countries).features.map((country) => ({
  country,
  isAsia: ASIA.has(country.properties.name),
  bounds: geoBounds(country),
}));
for (const name of ASIA) {
  if (!countries.some(({ country }) => country.properties.name === name)) throw new Error(`"${name}" is not in world-atlas`);
}

function countryAt(lat: number, lon: number) {
  return countries.find(({ country, bounds: [[west, south], [east, north]] }) => {
    const crossesDateLine = west > east;
    const isNear = lat >= south && lat <= north && (crossesDateLine || (lon >= west && lon <= east));
    return isNear && geoContains(country, [lon, lat]);
  });
}

function buildGrid(step: number, minLat: number, maxLat: number, isAsia: boolean): DotGrid {
  if (!(step >= 0.5 && step <= 5)) throw new Error(`step must be between 0.5 and 5, got ${step}`);
  const rows = Math.floor((maxLat - minLat) / step + 1e-9) + 1;
  const bits: boolean[] = [];
  for (let row = 0; row < rows; row++) {
    const lat = minLat + row * step;
    const columns = Math.max(1, Math.round((360 * Math.cos((lat * Math.PI) / 180)) / step));
    for (let column = 0; column < columns; column++) {
      bits.push(countryAt(lat, -180 + ((column + 0.5) * 360) / columns)?.isAsia === isAsia);
    }
  }
  const bytes = new Uint8Array(Math.ceil(bits.length / 8));
  bits.forEach((bit, i) => { if (bit) bytes[i >> 3] |= 1 << (i & 7); });
  console.log(`${isAsia ? 'Asia' : 'World'}: step ${step}°, ${rows} rows, ${bits.filter(Boolean).length} land dots`);
  return { step, lat0: minLat, rows, land: Buffer.from(bytes).toString('base64') };
}

const world = buildGrid(Number(process.argv[2] ?? 1.4), -84, 84, false);
const asia = buildGrid(Number(process.argv[3] ?? 0.95), -12, 56, true);

const source = readFileSync(FILE, 'utf8');
const grids = /"world":\{[^}]*\},"asia":\{[^}]*\}/;
if (!grids.test(source)) throw new Error(`dot grids not found in ${FILE}`);
writeFileSync(FILE, source.replace(grids, `"world":${JSON.stringify(world)},"asia":${JSON.stringify(asia)}`));
