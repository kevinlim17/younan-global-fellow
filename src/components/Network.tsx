// "Our network" intro + globe + panel, ported line for line from the design board's script (Main.dc.html).
import { Component } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent, SVGProps } from 'react';
import { Button, Chip, Tag } from '../design/index.tsx';
import GEO from './geo.ts';
import ORGS from '../../data/organizations.json';

type Org = (typeof ORGS)[number];
type Scope = 'all' | 'national' | 'regional' | 'diaspora';
type LatLon = [number, number];
/** A point on the sphere as [sin φ, cos φ, λ] (λ in radians), ready for projection. */
type Pt = [number, number, number];
interface Border { rings: number[][]; pts: Pt[][]; box: [number, number, number, number] }
interface Place { key: string; code: string | null; en: string; ko: string; orgs: Org[]; codes: string[]; lat?: number; lon?: number; nx: number; ny: number }
/** A place on the globe under the current scope filter. */
type Shown = Place & { lat: number; lon: number; shown: Org[] };
interface Arc { from: LatLon; to: LatLon; base: string }
interface Drag { id: number; x: number; y: number; t: number; moved: boolean; el: HTMLElement }

const D = Math.PI / 180;
const SPEED = 0.11; // rad per second at spin = 1
const ZOOM_MIN = 1, ZOOM_MAX = 3.5;
const SCOPES: [Scope, string][] = [['all', 'All'], ['national', 'National'], ['regional', 'Regional'], ['diaspora', 'Diaspora']];
const SCOPE_LABEL: Record<string, string> = { national: 'National', regional: 'Regional', diaspora: 'Diaspora' };
// Pin position per place [lat, lon, nudgeX px, nudgeY px]. Key = ISO code, or country.en when the code is null.
const PLACE_POS: Record<string, number[]> = {
  KR: [36.4, 127.9], JP: [36.5, 138.5], TW: [23.7, 121], MN: [46.8, 103.1], TH: [15.5, 101], PH: [12.5, 122], ID: [-2.5, 118],
  MY: [4.2, 101.9, -6, -6], SG: [1.35, 103.8, 8, 10], MM: [21, 96], IN: [22.5, 79], BD: [23.7, 90.3, 0, 8], PK: [30, 69.5],
  NP: [28.4, 84.1], LK: [7.8, 80.7], BT: [27.4, 90.4, 2, -6], KG: [41.4, 74.7], HK: [22.3, 114.2, -6, 6],
  'Tibet': [32.5, 88, 0, -6], 'Southeast Asia': [7, 112]
};

// Land dots: one bit per grid point, rows of equal-area spacing (see geo.ts).
function buildDots(): Pt[] {
  const raw = atob(GEO.land), out: Pt[] = [];
  let bit = 0;
  for (let i = 0; i < GEO.rows; i++) {
    const lat = GEO.lat0 + i * GEO.step, n = Math.max(1, Math.round(360 * Math.cos(lat * D) / GEO.step));
    for (let k = 0; k < n; k++, bit++) {
      if (raw.charCodeAt(bit >> 3) & (1 << (bit & 7))) {
        const lon = -180 + (k + 0.5) * 360 / n;
        out.push([Math.sin(lat * D), Math.cos(lat * D), lon * D]);
      }
    }
  }
  return out;
}
// Borders: rings in degrees for hit tests, and as [sinφ, cosφ, λ] for drawing.
const BORDERS: Record<string, Border> = {};
Object.keys(GEO.borders).forEach((code) => {
  const rings = GEO.borders[code];
  let x0 = 180, x1 = -180, y0 = 90, y1 = -90;
  rings.forEach((r) => { for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); } });
  const pts = rings.map((r) => { const a: Pt[] = []; for (let i = 0; i < r.length; i += 2) a.push([Math.sin(r[i + 1] * D), Math.cos(r[i + 1] * D), r[i] * D]); return a; });
  BORDERS[code] = { rings, pts, box: [x0, x1, y0, y1] };
});
function inRings(lon: number, lat: number, b: Border) {
  if (lon < b.box[0] || lon > b.box[1] || lat < b.box[2] || lat > b.box[3]) return false;
  let c = false;
  for (const p of b.rings) {
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
      if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c;
    }
  }
  return c;
}
// Member countries of a regional place: hovering any of them lights the whole region.
const REGION_MEMBERS: Record<string, string[]> = { 'Southeast Asia': ['BN', 'KH', 'ID', 'LA', 'MY', 'MM', 'PH', 'SG', 'TH', 'TL', 'VN'] }; // ASEAN
// Places: organizations grouped by country (or region).
const PLACES: Record<string, Place> = {};
ORGS.forEach((o) => {
  const key = o.country.code || o.country.en;
  const p = PLACES[key] || (PLACES[key] = { key, code: o.country.code, en: o.country.en, ko: o.country.ko, orgs: [], codes: [], nx: 0, ny: 0 });
  p.orgs.push(o);
});
Object.values(PLACES).forEach((p) => {
  p.codes = (REGION_MEMBERS[p.key] || (p.code ? [p.code] : [])).filter((k) => BORDERS[k]);
  const b = p.code ? BORDERS[p.code] : undefined;
  const pos = PLACE_POS[p.key] || (b && [(b.box[2] + b.box[3]) / 2, (b.box[0] + b.box[1]) / 2]);
  // Runs at build time too: a place with no position is skipped with a warning, never a failed build.
  if (!pos) { console.warn(`[network] No globe position for "${p.key}"; skipping ${p.orgs.length} organization(s). Add it to PLACE_POS.`); return; }
  [p.lat, p.lon, p.nx, p.ny] = [pos[0], pos[1], pos[2] || 0, pos[3] || 0];
});
// Base (where a diaspora organization works from) [lat, lon]; other codes fall back to their border box.
const BASE_POS: Record<string, LatLon> = { US: [38.9, -77], GB: [51.5, -0.1], CA: [45.4, -75.7], AU: [-35.3, 149.1], DE: [52.5, 13.4], FR: [48.9, 2.3], NL: [52.4, 4.9], JP: [35.7, 139.7], KR: [37.6, 127], TW: [25, 121.5], TH: [13.8, 100.5] };
function basePos(base: Org['base']): LatLon | null {
  if (!base) return null;
  const bb = BORDERS[base.code];
  return BASE_POS[base.code] || (bb ? [(bb.box[2] + bb.box[3]) / 2, (bb.box[0] + bb.box[1]) / 2] : null);
}
const vec = (lat: number, lon: number): [number, number, number] => [Math.cos(lat * D) * Math.cos(lon * D), Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D)];
// Great-circle points from a to b ([lat, lon]), as [sinφ, cosφ, λ].
function arcPoints(a: LatLon, b: LatLon, n = 64): Pt[] {
  const A = vec(a[0], a[1]), B = vec(b[0], b[1]);
  const w = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))), sw = Math.sin(w) || 1, out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const ka = Math.sin((1 - i / n) * w) / sw, kb = Math.sin((i / n) * w) / sw;
    const x = ka * A[0] + kb * B[0], y = ka * A[1] + kb * B[1], z = ka * A[2] + kb * B[2], lat = Math.atan2(z, Math.hypot(x, y));
    out.push([Math.sin(lat), Math.cos(lat), Math.atan2(y, x)]);
  }
  return out;
}
// Centre of a set of [lat, lon] points, in degrees.
function centreOf(points: LatLon[]): LatLon {
  const v = points.reduce<number[]>((s, p) => { const q = vec(p[0], p[1]); return [s[0] + q[0], s[1] + q[1], s[2] + q[2]]; }, [0, 0, 0]);
  return [Math.atan2(v[2], Math.hypot(v[0], v[1])) / D, Math.atan2(v[1], v[0]) / D];
}
const safeUrl = (u: string | null | undefined) => (/^https?:\/\//.test(u || '') ? u : null);
const plural = (n: number) => n + (n === 1 ? ' organization' : ' organizations');

function orgView(o: Org, place: Shown) {
  const people = o.representatives.people.map((r) => ({
    name: r.name.primary + (r.name.secondary ? ` (${r.name.secondary})` : ''),
    role: [r.role, r.roleLocal].filter(Boolean).join(' · ')
  }));
  const repNote = o.representatives.note || ({ unknown: 'Not confirmed', none: 'No public representative' } as Record<string, string>)[o.representatives.status] || '';
  const L = o.links, links: { label: string; href: string }[] = [];
  ([['Website', L.website], ['Instagram', L.instagram], ['Facebook', L.facebook], ['X', L.x]] as const).forEach(([label, u]) => { if (u && safeUrl(u)) links.push({ label, href: u }); });
  (L.others || []).forEach((x: { url: string; label: string | null }) => { if (safeUrl(x.url)) links.push({ label: x.label || x.url.replace(/^https?:\/\//, '').replace(/\/$/, ''), href: x.url }); });
  type Contact = (typeof o.contacts)[number];
  const contacts = o.contacts.map((c: Contact) => {
    const href = c.type === 'email' ? 'mailto:' + c.value : c.type === 'phone' ? 'tel:' + c.value.replace(/[^+\d]/g, '') : safeUrl(c.value);
    return { c, href };
  }).filter((x): x is { c: Contact; href: string } => !!x.href);
  const first = contacts.find((x) => x.c.type === 'email') || contacts.find((x) => x.c.type === 'form' || x.c.type === 'dm');
  const primary = first && {
    label: first.c.type === 'email' ? 'Send an email' : first.c.label || (first.c.type === 'form' ? 'Contact form' : 'Direct message'),
    href: first.href, target: first.c.type === 'email' ? undefined : '_blank'
  };
  const kinds: Record<string, string> = { email: 'Email', phone: 'Phone', form: 'Form', dm: 'DM' };
  const web = (c: Contact) => c.type === 'form' || c.type === 'dm';
  const rest = contacts.map(({ c, href }) => ({
    kind: kinds[c.type] || c.type, href, target: web(c) ? '_blank' : undefined,
    text: web(c) ? (c.label || 'Open') : c.value,
    note: [c.label && !web(c) ? c.label : '', c.note || ''].filter(Boolean).map((s) => ' · ' + s).join('')
  }));
  return {
    name: o.name.primary, secondary: o.name.secondary || '', secondaryLang: o.name.secondaryLang || undefined, hasSecondary: !!o.name.secondary,
    placeLine: o.base ? `${place.en} · based in ${o.base.en}` : place.en,
    scopeLabel: SCOPE_LABEL[o.scope] || o.scope, type: o.type || '—',
    aliases: (o.aliases || []).join(', '), hasAliases: (o.aliases || []).length > 0,
    reps: people, repNote, hasRepNote: !!repNote,
    themes: o.themes || [],
    activities: o.activities || '', hasActivities: !!o.activities,
    primary, hasPrimary: !!primary,
    contacts: rest, hasContacts: rest.length > 0,
    contactNote: o.contactNote || '', hasContactNote: !!o.contactNote,
    links, hasLinks: links.length > 0
  };
}

// Text styles shared by the panel (from the design's inline styles).
const MUTED: CSSProperties = { color: '#5c5b6b' };
const LABEL: CSSProperties = { margin: 0, fontSize: 12, lineHeight: '18px', fontWeight: 700, color: '#5c5b6b' };
const H2: CSSProperties = { margin: 0, fontSize: 24, lineHeight: '31.2px', fontWeight: 800 };
const SUB: CSSProperties = { margin: 0, fontSize: 14, lineHeight: '22px', color: '#5c5b6b' };
const ICON: SVGProps<SVGSVGElement> = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.5, strokeLinecap: 'round', 'aria-hidden': true };

/** Design knobs: spin speed (0–3, default 1) and globe tilt in degrees (0–35, default 18). */
interface Props {
  spin?: number; tilt?: number;
  /** Flat flag images (data URIs) by ISO code, picked at build time in index.astro. Places without a code (regions, Tibet) have none. */
  flags?: Record<string, string>;
}
interface State { hover: string | null; sel: string | null; org: number | null; scope: Scope; rot: number; tiltOff: number; zoom: number; dragging: boolean; infoOpen: boolean }

export default class Network extends Component<Props, State> {
  state: State = { hover: null, sel: null, org: null, scope: 'all', rot: 0, tiltOff: 0, zoom: 1, dragging: false, infoOpen: false };
  rot = 105 * D;
  tiltOff = 0;
  vel = 0;
  drag: Drag | null = null;
  target: number | null = null;
  targetTilt: number | null = null;
  zoom = 1;
  zoomT = 1;
  cv: HTMLCanvasElement | null = null;
  globeEl: HTMLDivElement | null = null;
  dots: Pt[] | null = null;
  reduce = false;
  last = 0;
  raf = 0;
  justDragged = false;
  cvRef = (el: HTMLCanvasElement | null) => { this.cv = el; };
  // Native wheel listener: React's is passive, and ⌘/Ctrl + wheel (and trackpad pinch) must not zoom the page.
  globeRef = (el: HTMLDivElement | null) => {
    if (this.globeEl) this.globeEl.removeEventListener('wheel', this.onWheel);
    this.globeEl = el;
    if (el) el.addEventListener('wheel', this.onWheel, { passive: false });
  };
  onWheel = (e: WheelEvent) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    this.setZoom(this.zoomT * Math.exp(-e.deltaY * 0.01));
  };
  setZoom(v: number) {
    this.zoomT = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, v));
    this.forceUpdate();
  }
  onGlobeKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key, mod = e.metaKey || e.ctrlKey;
    if (k === '+' || k === '=') this.setZoom(this.zoomT * 1.25);
    else if (k === '-' || k === '_') this.setZoom(this.zoomT / 1.25);
    else if (k === '0' && mod) this.setZoom(1);
    else if (k === 'Escape' && this.state.infoOpen) this.setState({ infoOpen: false });
    else if (k === 'ArrowLeft' || k === 'ArrowRight') { this.target = null; this.rot += (k === 'ArrowLeft' ? -0.17 : 0.17) / this.zoom; }
    else if (k === 'ArrowUp' || k === 'ArrowDown') { this.target = null; this.tiltOff += (k === 'ArrowUp' ? 0.12 : -0.12) / this.zoom; }
    else return;
    e.preventDefault(); // keeps ⌘ + on the globe instead of zooming the page
  };

  componentDidMount() {
    this.dots = buildDots();
    this.reduce = !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const loop = (t: number) => {
      const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0;
      this.last = t;
      if (this.zoom !== this.zoomT) {
        const dz = this.zoomT - this.zoom;
        this.zoom += Math.abs(dz) < 0.002 ? dz : dz * Math.min(1, dt * 10);
      }
      if (this.drag && this.drag.moved) {
        // the pointer is turning the globe
      } else if (this.target != null) {
        const diff = ((this.target - this.rot) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
        this.rot += Math.abs(diff) < 0.001 ? diff : diff * Math.min(1, dt * 4);
        if (this.targetTilt != null) {
          const want = this.targetTilt - (this.props.tilt ?? 18) * D, d2 = want - this.tiltOff;
          this.tiltOff += Math.abs(d2) < 0.001 ? d2 : d2 * Math.min(1, dt * 4);
        }
      } else if (Math.abs(this.vel) > 0.02) {
        this.rot += this.vel * dt; // coast after a fling
        this.vel *= Math.exp(-dt * 2.5);
      } else if (!this.state.hover && !this.reduce) {
        this.rot += dt * SPEED * (this.props.spin ?? 1) / this.zoom;
      }
      this.draw();
      if (this.rot !== this.state.rot || this.tiltOff !== this.state.tiltOff || this.zoom !== this.state.zoom) this.setState({ rot: this.rot, tiltOff: this.tiltOff, zoom: this.zoom });
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  componentWillUnmount() { cancelAnimationFrame(this.raf); }
  componentDidUpdate(_prevProps: Props, prevState: State) {
    // A scope change can hide the open place: close the panel then.
    if (prevState && prevState.scope !== this.state.scope && this.state.sel && !this.visible().some((p) => p.key === this.state.sel)) this.close();
  }

  // Lines base → target for the diaspora organizations of the hovered or open place.
  activeArcs(): Arc[] {
    const { hover, sel, org } = this.state, vis = this.visible(), out: Arc[] = [];
    const add = (p: Shown, list: Org[]) => list.forEach((o) => { const b = basePos(o.base); if (b && o.base) out.push({ from: b, to: [p.lat, p.lon], base: o.base.en }); });
    const sp = sel && vis.find((p) => p.key === sel);
    if (sp) add(sp, org ? sp.shown.filter((o) => o.id === org) : sp.shown);
    const hp = hover && hover !== sel && vis.find((p) => p.key === hover);
    if (hp) add(hp, hp.shown);
    return out;
  }
  // Turn the globe to the place, or, with diaspora lines, so the whole of every line faces the viewer.
  aim(place: Shown, orgs: Org[]) {
    const pts: LatLon[] = [[place.lat, place.lon]];
    orgs.forEach((o) => { const b = basePos(o.base); if (b) arcPoints(b, [place.lat, place.lon], 16).forEach((q) => pts.push([Math.atan2(q[0], q[1]) / D, q[2] / D])); });
    const [lat, lon] = pts.length > 1 ? centreOf(pts) : pts[0];
    if (pts.length > 1) this.zoomT = 1;
    this.target = lon * D;
    this.targetTilt = Math.max(-30, Math.min(62, lat)) * D;
  }
  flag(code: string | null) { return code ? this.props.flags?.[code] : undefined; }
  tiltRad() {
    const base = (this.props.tilt ?? 18) * D;
    return Math.max(-60 * D, Math.min(70 * D, base + this.tiltOff));
  }
  visible(): Shown[] {
    const s = this.state.scope;
    return Object.values(PLACES).map((p) => ({ ...p, shown: s === 'all' ? p.orgs : p.orgs.filter((o) => o.scope === s) }))
      .filter((p): p is Shown => p.shown.length > 0 && p.lat != null);
  }

  draw() {
    const cv = this.cv; if (!cv || !this.dots) return;
    const w = cv.clientWidth; if (!w) return;
    const dpr = window.devicePixelRatio || 1, px = Math.round(w * dpr);
    if (cv.width !== px) { cv.width = px; cv.height = px; }
    const ctx = cv.getContext('2d'); if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, w);
    const disc = w / 2 - 2, R = disc * this.zoom, c = w / 2, t = this.tiltRad(), s0 = Math.sin(t), c0 = Math.cos(t), rot = this.rot;
    ctx.save();
    ctx.beginPath(); ctx.arc(c, c, disc, 0, 6.2832); ctx.clip();
    const proj = (q: Pt): Pt => {
      const dl = q[2] - rot, cl = Math.cos(dl), cosc = s0 * q[0] + c0 * q[1] * cl;
      let x = q[1] * Math.sin(dl), y = c0 * q[0] - s0 * q[1] * cl;
      if (cosc < 0) { const m = Math.hypot(x, y) || 1; x /= m; y /= m; } // pin hidden points to the rim
      return [c + R * x, c - R * y, cosc];
    };
    const ringPath = (bs: Border[]) => {
      ctx.beginPath();
      let any = false;
      for (const ring of bs.flatMap((b) => b.pts)) {
        const ps = ring.map(proj);
        if (ps.every((p) => p[2] < 0)) continue;
        any = true;
        ps.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
      }
      return any;
    };
    const vis = this.visible(), lit = new Set([this.state.hover, this.state.sel].filter(Boolean));
    const litCodes = new Set(vis.filter((p) => lit.has(p.key)).flatMap((p) => p.codes));
    const allCodes = new Set(vis.flatMap((p) => p.codes));
    ctx.fillStyle = '#fcf5af';
    if (litCodes.size && ringPath([...litCodes].map((k) => BORDERS[k]))) ctx.fill('evenodd');
    // Dot size scales with the grid spacing (the design was drawn for a 1.8° grid), so a denser grid doesn't merge into blobs.
    const r = Math.max(1, w / 360) * Math.sqrt(this.zoom) * Math.sqrt(GEO.step / 1.8);
    ctx.fillStyle = '#020024';
    for (const d of this.dots) {
      const dl = d[2] - rot, cl = Math.cos(dl), cosc = s0 * d[0] + c0 * d[1] * cl;
      if (cosc <= 0) continue;
      ctx.globalAlpha = 0.22 + 0.55 * cosc;
      ctx.beginPath();
      ctx.arc(c + R * d[1] * Math.sin(dl), c - R * (c0 * d[0] - s0 * d[1] * cl), r * (0.55 + 0.45 * cosc), 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#020024';
    ctx.lineJoin = 'round';
    allCodes.forEach((k) => {
      const on = litCodes.has(k);
      ctx.globalAlpha = on ? 1 : 0.45;
      ctx.lineWidth = on ? 2.25 : 1;
      if (ringPath([BORDERS[k]])) ctx.stroke();
    });
    ctx.globalAlpha = 1;
    const dash = this.reduce ? 0 : -(this.last || 0) / 50; // dashes flow from base to target
    ctx.lineCap = 'round';
    this.activeArcs().forEach((a) => {
      const ps = arcPoints(a.from, a.to).map(proj);
      const path = () => {
        ctx.beginPath();
        let pen = false;
        for (const q of ps) { if (q[2] < 0) { pen = false; continue; } if (pen) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); pen = true; }
      };
      path(); ctx.setLineDash([]); ctx.strokeStyle = '#fcf5af'; ctx.lineWidth = 7; ctx.stroke();
      path(); ctx.setLineDash([7, 6]); ctx.lineDashOffset = dash; ctx.strokeStyle = '#020024'; ctx.lineWidth = 2.25; ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Which participating country is under the pointer, if any.
  placeAt(e: { currentTarget: HTMLElement; clientX: number; clientY: number }) {
    const el = e.currentTarget, rect = el.getBoundingClientRect(), disc = rect.width / 2 - 3, R = disc * this.zoom;
    const x = (e.clientX - rect.left - rect.width / 2) / R, y = -(e.clientY - rect.top - rect.height / 2) / R;
    if (Math.hypot(x, y) * this.zoom >= 1) return null; // outside the disc
    const rho = Math.hypot(x, y);
    if (rho >= 1) return null;
    const t = this.tiltRad(), s0 = Math.sin(t), c0 = Math.cos(t), cz = Math.asin(rho), sc = Math.sin(cz), cc = Math.cos(cz);
    const lat = Math.asin(cc * s0 + (rho ? (y * sc * c0) / rho : 0)) / D;
    let lon = (this.rot + Math.atan2(x * sc, rho * cc * c0 - y * sc * s0)) / D;
    lon = ((lon + 540) % 360) - 180;
    // A country's own place wins; otherwise the region it belongs to (e.g. Vietnam → Southeast Asia).
    const vis = this.visible(), on = (k: string) => BORDERS[k] && inRings(lon, lat, BORDERS[k]);
    const hit = vis.find((p) => !REGION_MEMBERS[p.key] && p.code && on(p.code)) || vis.find((p) => REGION_MEMBERS[p.key] && p.codes.some(on));
    return hit ? hit.key : null;
  }

  onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button > 0 || (e.target as Element).closest('.yn-zoom')) return;
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, el: e.currentTarget };
    this.vel = 0;
  };
  onMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = this.drag;
    if (!g || e.pointerId !== g.id) {
      if (e.pointerType === 'mouse' && !(e.target as Element).closest('.yn-pin, .yn-zoom')) {
        const k = this.placeAt(e);
        if (k !== this.state.hover) this.setState({ hover: k });
      }
      return;
    }
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.moved) {
      if (Math.hypot(dx, dy) < 5) return; // a short wobble is still a click
      g.moved = true;
      this.target = null; this.targetTilt = null;
      try { g.el.setPointerCapture(g.id); } catch (err) { /* pointer already gone */ }
      this.setState({ dragging: true, hover: null });
    }
    const R = (g.el.clientWidth / 2 || 300) * this.zoom, now = performance.now(), sec = Math.max(1, now - g.t) / 1000;
    const dr = -dx / R, base = (this.props.tilt ?? 18) * D;
    this.rot += dr;
    this.tiltOff = Math.max(-60 * D, Math.min(70 * D, base + this.tiltOff + dy / R)) - base;
    this.vel = Math.max(-6, Math.min(6, 0.8 * (dr / sec) + 0.2 * this.vel));
    g.x = e.clientX; g.y = e.clientY; g.t = now;
  };
  onUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = this.drag;
    if (!g || e.pointerId !== g.id) return;
    this.drag = null;
    if (!g.moved) return;
    this.justDragged = true;
    if (performance.now() - g.t > 80) this.vel = 0; // held still before letting go: no fling
    this.setState({ dragging: false });
  };
  onGlobeClick = (e: MouseEvent<HTMLDivElement>) => {
    if (this.justDragged) { this.justDragged = false; return; }
    if ((e.target as Element).closest('.yn-pin, .yn-zoom')) return;
    const k = this.placeAt(e);
    if (k) this.select(k);
  };

  select(key: string) {
    const shown = this.visible().find((v) => v.key === key);
    if (!shown) return;
    this.setState({ sel: key, org: shown.shown.length === 1 ? shown.shown[0].id : null, hover: null });
    this.aim(shown, shown.shown);
  }
  close = () => { this.target = null; this.targetTilt = null; this.setState({ sel: null, org: null }); };
  leaveGlobe = () => { if (!this.drag) this.setState({ hover: null }); };
  leavePin = () => this.setState({ hover: null });

  render() {
    const { hover, sel, org, scope, dragging, infoOpen } = this.state;
    const t = this.tiltRad(), s0 = Math.sin(t), c0 = Math.cos(t);
    const vis = this.visible();
    const pins: { key: string; cls: string; style: CSSProperties; label: string; count: number; planted: boolean; flag?: string; pick: () => void; enter: () => void }[] = [];
    let tip = null as { name: string; sub: string; style: CSSProperties } | null;
    vis.forEach((p) => {
      const la = p.lat * D, dl = p.lon * D - this.rot, cl = Math.cos(dl);
      const cosc = Math.sin(la) * s0 + Math.cos(la) * c0 * cl;
      if (cosc < 0.06) return;
      const z = 49 * this.zoom, x = 50 + z * Math.cos(la) * Math.sin(dl), y = 50 - z * (c0 * Math.sin(la) - s0 * Math.cos(la) * cl);
      if (Math.hypot(x - 50, y - 50) > 48) return;
      const pos = { left: `calc(${x.toFixed(3)}% + ${p.nx}px)`, top: `calc(${y.toFixed(3)}% + ${p.ny}px)` };
      const alt = p.shown.every((o) => o.scope !== 'national');
      pins.push({
        key: p.key,
        cls: 'yn-pin' + (alt ? ' is-alt' : '') + (p.key === sel ? ' is-sel' : '') + (p.key === hover ? ' is-hover' : ''),
        style: { ...pos, opacity: Math.min(1, cosc * 5), zIndex: Math.round(cosc * 100) + (p.key === hover || p.key === sel ? 100 : 0) },
        label: `${p.en}, ${plural(p.shown.length)}`, count: p.shown.length,
        planted: p.key === sel, flag: this.flag(p.code),
        pick: () => this.select(p.key),
        enter: () => this.setState({ hover: p.key })
      });
      if (p.key === hover && p.key !== sel) tip = { name: p.en, sub: plural(p.shown.length), style: pos };
    });
    const bases: { label: string; style: CSSProperties }[] = [];
    this.activeArcs().forEach((a) => {
      if (bases.some((b) => b.label === 'Base · ' + a.base)) return;
      const la = a.from[0] * D, dl = a.from[1] * D - this.rot, cl = Math.cos(dl);
      if (Math.sin(la) * s0 + Math.cos(la) * c0 * cl < 0.06) return;
      const z = 49 * this.zoom, x = 50 + z * Math.cos(la) * Math.sin(dl), y = 50 - z * (c0 * Math.sin(la) - s0 * Math.cos(la) * cl);
      if (Math.hypot(x - 50, y - 50) > 48) return;
      bases.push({ label: 'Base · ' + a.base, style: { left: `${x.toFixed(3)}%`, top: `${y.toFixed(3)}%` } });
    });
    const place = vis.find((p) => p.key === sel);
    const o = place && org && place.shown.find((x) => x.id === org);
    const kicker = place && (place.shown.every((x) => x.scope !== 'national') ? SCOPE_LABEL[place.shown[0].scope] : 'National');
    const counts: Record<string, number> = { all: ORGS.length };
    ORGS.forEach((x) => { counts[x.scope] = (counts[x.scope] || 0) + 1; });
    const multi = !!o && !!place && place.shown.length > 1;
    const v = o && place ? orgView(o, place) : null;
    const zoomMax = this.zoomT >= ZOOM_MAX - 0.001, zoomMin = this.zoomT <= ZOOM_MIN + 0.001;
    const globeCls = 'yn-globe' + (dragging ? ' is-drag' : hover ? ' is-over' : '') + (place ? ' is-open' : '');

    return (
      <main className="yn-main" style={{ maxWidth: 1376, margin: '0 auto', boxSizing: 'border-box', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 48 }}>
        <section className={'yn-intro' + (place ? ' is-open' : '')} style={{ flex: '1 1 360px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <h1 className="yn-title">Asia’s NextGen Democracy Movements &amp;&nbsp;Initiatives</h1>
          <p className="yn-lede" style={{ margin: 0, fontSize: 16, lineHeight: '28px', textWrap: 'pretty' }}>Youth-led organizations working for democracy and political participation across Asia.<br />Turn the globe, hover a country to light up its borders, and click it to meet its organizations.</p>
          <div role="group" aria-label="Filter by scope" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SCOPES.filter(([k]) => counts[k]).map(([k, label]) => (
              <Chip key={k} active={scope === k} count={counts[k]} onClick={() => this.setState({ scope: k, hover: null })}>{label}</Chip>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 24px', fontSize: 14, lineHeight: '20px', fontWeight: 700 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><i aria-hidden="true" style={{ width: 14, height: 14, boxSizing: 'border-box', borderRadius: '50%', background: '#fcf5af', border: '2px solid #020024' }}></i>{vis.reduce((n, p) => n + p.shown.length, 0)} organizations</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><i aria-hidden="true" style={{ width: 14, height: 14, boxSizing: 'border-box', borderRadius: '50%', background: '#c1dbf6', border: '2px solid #020024' }}></i>{vis.length} countries &amp; regions</span>
          </div>
        </section>
        <section className="yn-globe-col" aria-label="Organizations on the globe" style={{ flex: '1 1 560px', minWidth: 0, position: 'relative', display: 'flex', justifyContent: 'center' }}>
          <div className={globeCls} ref={this.globeRef} tabIndex={0} role="group" aria-label="Globe: drag to turn, arrow keys to turn, ⌘ + and ⌘ − to zoom" onKeyDown={this.onGlobeKey} onPointerDown={this.onDown} onPointerMove={this.onMove} onPointerUp={this.onUp} onPointerCancel={this.onUp} onPointerLeave={this.leaveGlobe} onClick={this.onGlobeClick} style={{ position: 'relative', width: '100%', maxWidth: 640, aspectRatio: '1 / 1' }}>
            <div aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#c1dbf6', border: '3px solid #020024', boxShadow: '6px 8px 4px 0 #fcf5af' }}></div>
            <canvas ref={this.cvRef} aria-hidden="true" style={{ position: 'absolute', left: 3, top: 3, width: 'calc(100% - 6px)', height: 'calc(100% - 6px)', borderRadius: '50%' }}></canvas>
            {bases.map((b) => <div key={b.label} className="yn-base" style={b.style}><i></i><span>{b.label}</span></div>)}
            {pins.map((p) => (
              <button key={p.key} type="button" className={p.cls} style={p.style} aria-label={p.label} onClick={p.pick} onMouseEnter={p.enter} onMouseLeave={this.leavePin} onFocus={p.enter} onBlur={this.leavePin}><i>{p.count}</i>{p.planted && <span className="yn-flag" aria-hidden="true"><span className="yn-flag-cloth">{p.flag && <img src={p.flag} alt="" />}</span></span>}</button>
            ))}
            {tip && <div className="yn-tip" style={tip.style}><b>{tip.name}</b><span style={MUTED}>{tip.sub}</span></div>}
            <div className="yn-zoom">
              {infoOpen && (
                <div id="yn-info" className="yn-info" role="note">
                  <p style={LABEL}>How to use the globe</p>
                  <p style={{ margin: 0 }}>※ Drag to turn the globe. After clicking it, the arrow keys turn it too.</p>
                  <p style={{ margin: 0 }}>※ Zoom: click the globe, then press ⌘ + / ⌘ − (Ctrl on Windows), pinch, or use the + and − buttons. ⌘ 0 resets.</p>
                  <p style={{ margin: 0 }}>※ Dashed pins are regional and diaspora organizations, shown where they work. Hover or click a diaspora pin to see a dashed line from its home base.</p>
                  <p style={{ margin: 0, color: '#5c5b6b' }}>Map data: Natural Earth.</p>
                </div>
              )}
              <button type="button" aria-label="Zoom in" onClick={() => this.setZoom(this.zoomT * 1.4)} disabled={zoomMax}><svg {...ICON}><path d="M12 5v14M5 12h14"></path></svg></button>
              <button type="button" aria-label="Zoom out" onClick={() => this.setZoom(this.zoomT / 1.4)} disabled={zoomMin}><svg {...ICON}><path d="M5 12h14"></path></svg></button>
              <button type="button" className="yn-info-btn" aria-label="How to use the globe" aria-expanded={infoOpen} aria-controls="yn-info" onClick={() => this.setState({ infoOpen: !infoOpen })}><svg {...ICON} width="20" height="20"><path d="M12 11v6"></path><circle cx="12" cy="7.2" r="0.6" fill="currentColor"></circle></svg></button>
            </div>
          </div>
          {place && (
            <aside className="yn-panel" aria-label={o ? o.name.primary : place.en} onKeyDown={(e) => { if (e.key === 'Escape') this.close(); }} style={{ position: 'absolute', right: 0, top: 24, zIndex: 400, width: 448, maxHeight: 664, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', background: '#faf9f6', border: '3px solid #020024', borderRadius: 24, boxShadow: '6px 8px 4px 0 #fcf5af', overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 16px 8px 20px' }}>
                {multi
                  ? <button type="button" className="yn-ghost" onClick={() => this.select(place.key)}><svg {...ICON} strokeLinejoin="round"><path d="M15 6l-6 6 6 6"></path></svg>{place.en}</button>
                  : <span style={{ ...LABEL, fontSize: 14, lineHeight: '20px' }}>{kicker}</span>}
                <button type="button" aria-label="Close" onClick={this.close} style={{ flex: 'none', width: 44, height: 44, borderRadius: '50%', border: '2px solid #020024', background: '#faf9f6', color: '#020024', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><svg {...ICON}><path d="M6 6l12 12M18 6L6 18"></path></svg></button>
              </div>
              <div style={{ overflowY: 'auto', padding: '4px 24px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
                {!o && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <h2 style={H2}>{this.flag(place.code) && <img className="yn-flag-chip" src={this.flag(place.code)} alt="" />}{place.en}</h2>
                      <p style={SUB}>{plural(place.shown.length)}</p>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {place.shown.map((x) => (
                        <button key={x.id} type="button" className="yn-org" onClick={() => { this.setState({ org: x.id }); this.aim(place, [x]); }}>
                          <span style={{ fontSize: 16, lineHeight: '22px', fontWeight: 800 }}>{x.name.primary}</span>
                          {x.name.secondary && <span lang={x.name.secondaryLang || undefined} style={{ fontSize: 14, lineHeight: '20px', color: '#5c5b6b' }}>{x.name.secondary}</span>}
                          <span style={{ fontSize: 12, lineHeight: '18px', color: '#5c5b6b' }}>{x.type || ''}</span>
                          <span className="so-tags" style={{ marginTop: 2 }}>
                            {(x.themes || []).slice(0, 3).map((label) => <span key={label} className="so-tag">{label}</span>)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {v && (
                  <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <h2 style={H2}>{v.name}</h2>
                      {v.hasSecondary && <p lang={v.secondaryLang} style={{ margin: 0, fontSize: 16, lineHeight: '24px' }}>{v.secondary}</p>}
                      <p style={SUB}>{v.placeLine}</p>
                    </div>
                    <dl style={{ margin: 0, padding: '12px 0', display: 'grid', gridTemplateColumns: '132px minmax(0, 1fr)', gap: '8px 16px', fontSize: 14, lineHeight: '22px', borderTop: '1px solid #02002433', borderBottom: '1px solid #02002433' }}>
                      <dt>Scope</dt><dd>{v.scopeLabel}</dd>
                      <dt>Type</dt><dd>{v.type}</dd>
                      {v.hasAliases && <><dt>Also known as</dt><dd>{v.aliases}</dd></>}
                      <dt>Representatives</dt>
                      <dd style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {v.reps.map((r, i) => <span key={i}><b>{r.name}</b><span style={MUTED}> · {r.role}</span></span>)}
                        {v.hasRepNote && <span style={MUTED}>{v.repNote}</span>}
                      </dd>
                    </dl>
                    <div className="so-tags">
                      {v.themes.map((label) => <Tag key={label}>{label}</Tag>)}
                    </div>
                    {v.hasActivities && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <p style={LABEL}>Activities</p>
                        <p lang="ko" style={{ margin: 0, fontSize: 15, lineHeight: '26px' }}>{v.activities}</p>
                      </div>
                    )}
                    {v.primary && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                        <Button variant="primary" href={v.primary.href} target={v.primary.target}>{v.primary.label}</Button>
                      </div>
                    )}
                    {v.hasContacts && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14, lineHeight: '22px' }}>
                        <p style={LABEL}>Contact</p>
                        {v.contacts.map((k, i) => (
                          <span key={i}><span style={MUTED}>{k.kind} </span><a href={k.href} target={k.target} rel="noopener">{k.text}</a><span style={MUTED}>{k.note}</span></span>
                        ))}
                      </div>
                    )}
                    {v.hasContactNote && <p style={SUB}>※ {v.contactNote}</p>}
                    {v.hasLinks && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <p style={LABEL}>Links</p>
                        <div className="so-tags">
                          {v.links.map((l) => <a key={l.href} className="so-tag" href={l.href} target="_blank" rel="noopener">{l.label} ↗</a>)}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </aside>
          )}
        </section>
      </main>
    );
  }
}
