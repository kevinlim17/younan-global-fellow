import { Component, createRef } from 'react';
import type { ContextType, KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import { drawGlobe } from '../../globe/draw.ts';
import { buildDotLayers } from '../../globe/land.ts';
import { centreOf, greatCircle } from '../../globe/math.ts';
import { GlobeMotion } from '../../globe/motion.ts';
import { arcsTo } from '../../globe/places.ts';
import { placeAt, projectToDisc } from '../../globe/projection.ts';
import type { Arc, DotLayer, Org, ShownPlace, View } from '../../globe/types.ts';
import { LangContext } from '../../i18n/context.ts';
import { messages } from '../../i18n/messages.ts';
import BaseMarker from './BaseMarker.tsx';
import Pin from './Pin.tsx';
import PinTip from './PinTip.tsx';
import ZoomControls from './ZoomControls.tsx';
import '../../styles/globe.css';

interface Props {
  places: ShownPlace[];
  openPlace?: ShownPlace;
  openOrg?: Org;
  flags: Record<string, string>;
  onOpen: (place: ShownPlace) => void;
  /** Idle speed, 0–3. */
  spin?: number;
  /** Starting tilt in degrees, 0–35. */
  tilt?: number;
}

interface State {
  view: View;
  hoverKey: string | null;
  isDragging: boolean;
  isHelpOpen: boolean;
}

interface Drag {
  pointerId: number;
  x: number;
  y: number;
  time: number;
  /** Stays false for a click that wobbles a little. */
  hasMoved: boolean;
}

const isOn = (target: EventTarget, selector: string) => (target as Element).closest(selector) !== null;

/** The turnable globe: a canvas with the map, and pins laid over it. Handles turning, zooming and hovering. */
export default class Globe extends Component<Props, State> {
  static contextType = LangContext;
  declare context: ContextType<typeof LangContext>;

  private motion = new GlobeMotion(this.props.tilt ?? 18);
  private globe = createRef<HTMLDivElement>();
  private canvas = createRef<HTMLCanvasElement>();
  private dotLayers: DotLayer[] = [];
  private drag: Drag | null = null;
  private justDragged = false;
  private reducedMotion = false;
  private frame = 0;
  private lastFrameTime = 0;

  state: State = { view: this.motion.view, hoverKey: null, isDragging: false, isHelpOpen: false };

  // ---- Called by Network ----

  /** Turn to a place. With diaspora organizations, turn so that their whole line to home base is in sight. */
  aimAt(place: ShownPlace, orgs: Org[]) {
    const arcs = arcsTo(place, orgs);
    if (arcs.length) {
      this.motion.resetZoom();
      this.motion.aimAt(centreOf([[place.lat, place.lon], ...arcs.flatMap((arc) => greatCircle(arc.from, arc.to, 16))]));
    } else {
      this.motion.aimAt([place.lat, place.lon]);
    }
  }

  release() {
    this.motion.release();
  }

  // ---- Animation ----

  componentDidMount() {
    this.dotLayers = buildDotLayers();
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // React's own wheel listener is passive, so it could not stop the page from zooming.
    this.globe.current?.addEventListener('wheel', this.onWheel, { passive: false });
    this.frame = requestAnimationFrame(this.animate);
  }

  componentWillUnmount() {
    this.globe.current?.removeEventListener('wheel', this.onWheel);
    cancelAnimationFrame(this.frame);
  }

  private animate = (time: number) => {
    const seconds = this.lastFrameTime ? Math.min(0.05, (time - this.lastFrameTime) / 1000) : 0;
    this.lastFrameTime = time;

    const isIdle = !this.state.hoverKey && !this.reducedMotion;
    this.motion.step(seconds, isIdle ? (this.props.spin ?? 1) : 0);
    this.draw();

    const { view } = this.motion;
    const previous = this.state.view;
    if (view.rot !== previous.rot || view.tilt !== previous.tilt || view.zoom !== previous.zoom) this.setState({ view });
    this.frame = requestAnimationFrame(this.animate);
  };

  private draw() {
    if (!this.canvas.current) return;
    drawGlobe(this.canvas.current, {
      view: this.motion.view,
      dotLayers: this.dotLayers,
      places: this.props.places,
      lit: [this.state.hoverKey, this.props.openPlace?.key ?? null],
      arcs: this.visibleArcs(),
      dashOffset: this.reducedMotion ? 0 : -this.lastFrameTime / 50, // dashes flow from base to place
    });
  }

  /** Home-base lines of the open and the hovered place. */
  private visibleArcs(): Arc[] {
    const { places, openPlace, openOrg } = this.props;
    const hovered = places.find((place) => place.key === this.state.hoverKey && place.key !== openPlace?.key);
    return [
      ...(openPlace ? arcsTo(openPlace, openOrg ? [openOrg] : openPlace.shown) : []),
      ...(hovered ? arcsTo(hovered, hovered.shown) : []),
    ];
  }

  // ---- Zoom and keyboard ----

  private zoomBy(factor: number) {
    this.motion.zoomBy(factor);
    this.forceUpdate(); // the buttons' disabled state follows the goal right away
  }

  private onWheel = (event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey) return; // plain scrolling moves the page; a trackpad pinch sends ctrlKey
    event.preventDefault();
    this.zoomBy(Math.exp(-event.deltaY * 0.01));
  };

  private onKeyDown = (event: KeyboardEvent) => {
    const hasModifier = event.metaKey || event.ctrlKey;
    switch (event.key) {
      case '+':
      case '=':
        this.zoomBy(1.25);
        break;
      case '-':
      case '_':
        this.zoomBy(1 / 1.25);
        break;
      case '0':
        if (!hasModifier) return;
        this.motion.resetZoom();
        this.forceUpdate();
        break;
      case 'ArrowLeft':
        this.motion.turnBy(-0.17, 0);
        break;
      case 'ArrowRight':
        this.motion.turnBy(0.17, 0);
        break;
      case 'ArrowUp':
        this.motion.turnBy(0, 0.12);
        break;
      case 'ArrowDown':
        this.motion.turnBy(0, -0.12);
        break;
      case 'Escape':
        if (!this.state.isHelpOpen) return;
        this.setState({ isHelpOpen: false });
        break;
      default:
        return;
    }
    event.preventDefault(); // keeps ⌘ + on the globe instead of zooming the page
  };

  // ---- Pointer: hover, drag and click ----

  private onPointerDown = (event: PointerEvent) => {
    if (event.button > 0 || isOn(event.target, '.yn-zoom')) return;
    this.drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now(), hasMoved: false };
    this.motion.hold();
  };

  private onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (this.drag?.pointerId === event.pointerId) this.dragTo(event, this.drag);
    else if (event.pointerType === 'mouse' && !isOn(event.target, '.yn-pin, .yn-zoom')) this.hover(this.placeUnder(event)?.key ?? null);
  };

  private dragTo(event: PointerEvent<HTMLElement>, drag: Drag) {
    const globe = event.currentTarget;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.hasMoved) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.hasMoved = true;
      this.motion.startDrag();
      try {
        globe.setPointerCapture(event.pointerId);
      } catch {
        // the pointer is already gone
      }
      this.setState({ isDragging: true, hoverKey: null });
    }

    const now = performance.now();
    this.motion.dragBy(dx, dy, globe.clientWidth / 2 || 300, Math.max(1, now - drag.time) / 1000);
    Object.assign(drag, { x: event.clientX, y: event.clientY, time: now });
  }

  private onPointerUp = (event: PointerEvent) => {
    const { drag } = this;
    if (drag?.pointerId !== event.pointerId) return;
    this.drag = null;
    if (!drag.hasMoved) return;
    this.justDragged = true;
    this.motion.endDrag(performance.now() - drag.time <= 80); // held still before letting go: no fling
    this.setState({ isDragging: false });
  };

  private onPointerLeave = () => {
    if (!this.drag) this.hover(null);
  };

  private onClick = (event: MouseEvent<HTMLElement>) => {
    if (this.justDragged) {
      this.justDragged = false; // the click that ends a drag
      return;
    }
    if (isOn(event.target, '.yn-pin, .yn-zoom')) return;
    const place = this.placeUnder(event);
    if (place) this.open(place);
  };

  private placeUnder(event: MouseEvent<HTMLElement>) {
    return placeAt(this.props.places, event.currentTarget, event.clientX, event.clientY, this.motion.view);
  }

  private hover(hoverKey: string | null) {
    if (hoverKey !== this.state.hoverKey) this.setState({ hoverKey });
  }

  private open(place: ShownPlace) {
    this.hover(null);
    this.props.onOpen(place);
  }

  // ---- Rendering ----

  render() {
    const { hoverKey, isDragging, isHelpOpen } = this.state;
    const { openPlace } = this.props;
    const className = ['yn-globe', isDragging ? 'is-drag' : hoverKey && 'is-over', openPlace && 'is-open'].filter(Boolean).join(' ');

    return (
      <div
        ref={this.globe}
        className={className}
        tabIndex={0}
        role="group"
        aria-label={messages[this.context].globe.label}
        onKeyDown={this.onKeyDown}
        onPointerDown={this.onPointerDown}
        onPointerMove={this.onPointerMove}
        onPointerUp={this.onPointerUp}
        onPointerCancel={this.onPointerUp}
        onPointerLeave={this.onPointerLeave}
        onClick={this.onClick}
      >
        <div className="yn-ocean" aria-hidden="true" />
        <canvas ref={this.canvas} className="yn-map" aria-hidden="true" />
        {this.renderBases()}
        {this.renderPins()}
        <ZoomControls
          canZoomIn={this.motion.canZoomIn}
          canZoomOut={this.motion.canZoomOut}
          onZoomIn={() => this.zoomBy(1.4)}
          onZoomOut={() => this.zoomBy(1 / 1.4)}
          isHelpOpen={isHelpOpen}
          onToggleHelp={() => this.setState({ isHelpOpen: !isHelpOpen })}
        />
      </div>
    );
  }

  private renderBases() {
    const arcs = new Map(this.visibleArcs().map((arc) => [arc.base.code, arc])); // one marker per home country
    return [...arcs].map(([code, { base, from }]) => {
      const at = projectToDisc(from, this.motion.view);
      return at && <BaseMarker key={code} country={base} at={at} />;
    });
  }

  private renderPins() {
    const { places, openPlace, flags } = this.props;
    const pins = places.flatMap((place) => {
      const at = projectToDisc([place.lat, place.lon], this.motion.view);
      return at ? [{ place, at, isOpen: place.key === openPlace?.key, isHovered: place.key === this.state.hoverKey }] : [];
    });
    const hovered = pins.find((pin) => pin.isHovered && !pin.isOpen); // the open place has its flag there instead

    return (
      <>
        {pins.map(({ place, ...pin }) => (
          <Pin
            key={place.key}
            place={place}
            {...pin}
            flag={flags[place.code ?? '']}
            onOpen={() => this.open(place)}
            onEnter={() => this.hover(place.key)}
            onLeave={() => this.hover(null)}
          />
        ))}
        {hovered && <PinTip place={hovered.place} at={hovered.at} />}
      </>
    );
  }
}
