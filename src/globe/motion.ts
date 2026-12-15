import { RAD, clamp } from './math.ts';
import type { LatLon, View } from './types.ts';

const IDLE_SPEED = 0.11; // rad per second at spin = 1
const MIN_TILT = -60 * RAD;
const MAX_TILT = 70 * RAD;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;

/** Move `value` towards `goal`, landing on it once within `snap`. */
function ease(value: number, goal: number, amount: number, snap: number) {
  const distance = goal - value;
  return Math.abs(distance) < snap ? goal : value + distance * Math.min(1, amount);
}

/** How the globe turns and zooms over time: idle spin, drag and fling, and easing towards a place. */
export class GlobeMotion {
  private rot = 105 * RAD;
  private tilt: number;
  private zoom = 1;
  private zoomGoal = 1;
  /** Fling speed in rad per second. */
  private velocity = 0;
  private goal: { rot: number; tilt: number } | null = null;
  private dragging = false;

  constructor(tiltDegrees: number) {
    this.tilt = tiltDegrees * RAD;
  }

  get view(): View {
    return { rot: this.rot, tilt: clamp(this.tilt, MIN_TILT, MAX_TILT), zoom: this.zoom };
  }
  get canZoomIn() {
    return this.zoomGoal < MAX_ZOOM - 0.001;
  }
  get canZoomOut() {
    return this.zoomGoal > MIN_ZOOM + 0.001;
  }

  /** Advance by `seconds`. `spin` is the idle speed, 0 to stand still. */
  step(seconds: number, spin: number) {
    this.zoom = ease(this.zoom, this.zoomGoal, seconds * 10, 0.002);
    if (this.dragging) return;

    if (this.goal) {
      const fullTurn = 2 * Math.PI;
      const shortestTurn = ((((this.goal.rot - this.rot) % fullTurn) + 3 * Math.PI) % fullTurn) - Math.PI;
      this.rot = ease(this.rot, this.rot + shortestTurn, seconds * 4, 0.001);
      this.tilt = ease(this.tilt, this.goal.tilt, seconds * 4, 0.001);
    } else if (Math.abs(this.velocity) > 0.02) {
      this.rot += this.velocity * seconds;
      this.velocity *= Math.exp(-seconds * 2.5);
    } else {
      this.rot += (seconds * IDLE_SPEED * spin) / this.zoom;
    }
  }

  zoomBy(factor: number) {
    this.zoomGoal = clamp(this.zoomGoal * factor, MIN_ZOOM, MAX_ZOOM);
  }
  resetZoom() {
    this.zoomGoal = 1;
  }

  /** Turn until the point faces the viewer. */
  aimAt([lat, lon]: LatLon) {
    this.goal = { rot: lon * RAD, tilt: clamp(lat, -30, 62) * RAD };
  }
  /** Stop turning towards a place and go back to spinning. */
  release() {
    this.goal = null;
  }

  turnBy(rot: number, tilt: number) {
    this.goal = null;
    this.rot += rot / this.zoom;
    this.tilt += tilt / this.zoom;
  }

  /** A pointer touched the globe: stop any fling. */
  hold() {
    this.velocity = 0;
  }
  startDrag() {
    this.goal = null;
    this.dragging = true;
  }
  /** Follow the pointer by dx, dy px on a globe of the given radius. */
  dragBy(dx: number, dy: number, radius: number, seconds: number) {
    const turn = -dx / (radius * this.zoom);
    this.rot += turn;
    this.tilt = clamp(this.tilt + dy / (radius * this.zoom), MIN_TILT, MAX_TILT);
    this.velocity = clamp(0.8 * (turn / seconds) + 0.2 * this.velocity, -6, 6);
  }
  endDrag(fling: boolean) {
    this.dragging = false;
    if (!fling) this.velocity = 0;
  }
}
