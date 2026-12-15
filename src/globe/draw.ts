import { BORDERS } from './land.ts';
import { greatCircle, toSpherePoint } from './math.ts';
import type { Arc, DotLayer, ShownPlace, SpherePoint, View } from './types.ts';

const INK = '#020024';
const GLOW = '#fcf5af';
const FULL_CIRCLE = 2 * Math.PI;

interface Scene {
  view: View;
  dotLayers: DotLayer[];
  places: ShownPlace[];
  /** Keys of the places to light up. */
  lit: (string | null)[];
  arcs: Arc[];
  /** Moves the dashes along the arcs. */
  dashOffset: number;
}

/** Canvas position in px, and whether it is on the near side. */
type Project = (point: SpherePoint) => { x: number; y: number; depth: number };

export function drawGlobe(canvas: HTMLCanvasElement, scene: Scene) {
  const size = canvas.clientWidth;
  const ctx = canvas.getContext('2d');
  if (!size || !ctx) return;

  const pixelRatio = window.devicePixelRatio || 1;
  const pixels = Math.round(size * pixelRatio);
  if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const centre = size / 2;
  const disc = centre - 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(centre, centre, disc, 0, FULL_CIRCLE);
  ctx.clip();

  const project = projector(scene.view, centre, disc * scene.view.zoom);
  const codesOf = (places: ShownPlace[]) => new Set(places.flatMap((place) => place.codes));
  const litCodes = codesOf(scene.places.filter((place) => scene.lit.includes(place.key)));

  fillCountries(ctx, project, litCodes);
  const dotRadius = Math.max(1, size / 360) * Math.sqrt(scene.view.zoom);
  for (const layer of scene.dotLayers) drawDots(ctx, project, layer, dotRadius * layer.scale);
  strokeBorders(ctx, project, codesOf(scene.places), litCodes);
  drawArcs(ctx, project, scene.arcs, scene.dashOffset);
  ctx.restore();
}

function projector(view: View, centre: number, radius: number): Project {
  const sinTilt = Math.sin(view.tilt);
  const cosTilt = Math.cos(view.tilt);
  return ([sinLat, cosLat, lon]) => {
    const cosLon = Math.cos(lon - view.rot);
    const depth = sinTilt * sinLat + cosTilt * cosLat * cosLon;
    let x = cosLat * Math.sin(lon - view.rot);
    let y = cosTilt * sinLat - sinTilt * cosLat * cosLon;
    if (depth < 0) {
      // Pin hidden points to the rim, so half-visible countries close along it.
      const length = Math.hypot(x, y) || 1;
      x /= length;
      y /= length;
    }
    return { x: centre + radius * x, y: centre - radius * y, depth };
  };
}

/** Add the visible rings of the countries to a new path. */
function traceCountries(ctx: CanvasRenderingContext2D, project: Project, codes: Iterable<string>) {
  ctx.beginPath();
  for (const code of codes) {
    for (const ring of BORDERS[code].points) {
      const line = ring.map(project);
      if (line.every((point) => point.depth < 0)) continue;
      line.forEach(({ x, y }, i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
    }
  }
}

function fillCountries(ctx: CanvasRenderingContext2D, project: Project, codes: Set<string>) {
  ctx.fillStyle = GLOW;
  traceCountries(ctx, project, codes);
  ctx.fill('evenodd');
}

/** Land dots, smaller and fainter towards the rim. */
function drawDots(ctx: CanvasRenderingContext2D, project: Project, { points, rimOpacity, centreOpacity }: DotLayer, radius: number) {
  ctx.fillStyle = INK;
  for (const point of points) {
    const { x, y, depth } = project(point);
    if (depth <= 0) continue;
    ctx.globalAlpha = rimOpacity + (centreOpacity - rimOpacity) * depth;
    ctx.beginPath();
    ctx.arc(x, y, radius * (0.55 + 0.45 * depth), 0, FULL_CIRCLE);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function strokeBorders(ctx: CanvasRenderingContext2D, project: Project, codes: Set<string>, litCodes: Set<string>) {
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  for (const code of codes) {
    const isLit = litCodes.has(code);
    ctx.globalAlpha = isLit ? 1 : 0.45;
    ctx.lineWidth = isLit ? 2.25 : 1;
    traceCountries(ctx, project, [code]);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Dashed lines on a glow band, from home base to place. */
function drawArcs(ctx: CanvasRenderingContext2D, project: Project, arcs: Arc[], dashOffset: number) {
  ctx.lineCap = 'round';
  for (const arc of arcs) {
    ctx.beginPath();
    let penDown = false;
    for (const [lat, lon] of greatCircle(arc.from, arc.to)) {
      const { x, y, depth } = project(toSpherePoint(lat, lon));
      if (depth >= 0) {
        if (penDown) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      penDown = depth >= 0;
    }

    ctx.setLineDash([]);
    ctx.strokeStyle = GLOW;
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = dashOffset;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.25;
    ctx.stroke();
  }
  ctx.setLineDash([]);
}
