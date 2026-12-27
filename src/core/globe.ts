// The camera over the globe: it always looks at the middle of the Earth from above a point given by latitude and
// longitude, from a distance counted in the globe's radii. A drag turns the globe under the finger, slower the nearer
// the camera is; two fingers or the wheel change the height over the ground by a ratio. A flight to a place goes
// along the shortest way round the globe and rises on the way, so a long way is seen from higher up.
import { PLANET } from '../config.ts';
import { angleBetween, fromGlobe, toGlobe } from './geo.ts';
import { add, dot, length, scale, sub, type Vec3 } from './vec.ts';

export interface GlobeView {
  lat: number;
  lon: number;
  /** From the middle of the globe, in its radii; 1 is on the ground. */
  distance: number;
}

const G = PLANET.globe;

export function clampDistance(distance: number): number {
  return Math.min(G.farthest, Math.max(G.closest, distance));
}

/** Longitude kept within −180…180. */
export function wrapLon(lon: number): number {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

/**
 * A drag of `across` and `down`, as shares of the screen's shorter side: the point under the finger goes along with
 * it — the camera moves the other way, by an angle that shrinks with the height over the ground.
 */
export function turnGlobe(view: GlobeView, across: number, down: number): GlobeView {
  const deg = (G.turnDegPerScreen * (view.distance - 1)) / (G.farthest - 1);
  const lat = Math.min(G.maxLatDeg, Math.max(-G.maxLatDeg, view.lat + down * deg));
  // Near a pole a degree of longitude is short: the same drag turns it by more degrees.
  const lon = wrapLon(view.lon - (across * deg) / Math.max(0.2, Math.cos((view.lat * Math.PI) / 180)));
  return { lat, lon, distance: view.distance };
}

/** Nearer (below one) or farther (above one): the height over the ground changes by this factor. */
export function zoomGlobe(view: GlobeView, factor: number): GlobeView {
  return { ...view, distance: clampDistance(1 + (view.distance - 1) * factor) };
}

/** Where the camera stands. */
export function globeEye(view: GlobeView): Vec3 {
  return scale(toGlobe(view.lat, view.lon), view.distance);
}

/** How squarely a point of the ground faces the camera: 1 — straight at it, 0 — on the edge of the disc, below 0 — behind. */
export function facing(view: GlobeView, at: { lat: number; lon: number }): number {
  const point = toGlobe(at.lat, at.lon);
  const toEye = sub(globeEye(view), point);
  return dot(point, toEye) / length(toEye);
}

/** Slow start, slow end. */
export function ease(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export interface GlobeFlight {
  from: GlobeView;
  to: GlobeView;
  startedAt: number;
  durationMs: number;
}

export function flightProgress(flight: GlobeFlight, now: number): number {
  return flight.durationMs <= 0 ? 1 : Math.min(1, Math.max(0, (now - flight.startedAt) / flight.durationMs));
}

/** The point between two places on the shortest way round the globe, `t` of the way from the first. */
function between(a: { lat: number; lon: number }, b: { lat: number; lon: number }, t: number): { lat: number; lon: number } {
  const angle = angleBetween(a, b);
  if (angle < 1e-9) return a;
  const pa = toGlobe(a.lat, a.lon);
  const pb = toGlobe(b.lat, b.lon);
  const s = Math.sin(angle);
  const v: Vec3 = add(scale(pa, Math.sin((1 - t) * angle) / s), scale(pb, Math.sin(t * angle) / s));
  return fromGlobe(v);
}

/** The camera during a flight: along the shortest way, the height changing by a ratio and lifted in the middle. */
export function globeFlightAt(flight: GlobeFlight, now: number): GlobeView {
  const t = ease(flightProgress(flight, now));
  const { lat, lon } = between(flight.from, flight.to, t);
  const h0 = flight.from.distance - 1;
  const h1 = flight.to.distance - 1;
  const height = h0 * (h1 / h0) ** t + G.lift * angleBetween(flight.from, flight.to) * Math.sin(Math.PI * t);
  return { lat: Math.min(G.maxLatDeg, Math.max(-G.maxLatDeg, lat)), lon, distance: 1 + height };
}

/** The view right above a place at the given distance. */
export function above(at: { lat: number; lon: number }, distance: number): GlobeView {
  return { lat: Math.min(G.maxLatDeg, Math.max(-G.maxLatDeg, at.lat)), lon: wrapLon(at.lon), distance };
}
