// Latitude and longitude: a point of the globe (radius one, the same way round as the map of the Earth is laid
// on it) and metres east and north of a place. The size of the Earth is NASA's (src/data/earth.json).
import earth from '../data/earth.json';
import { dot, normalize, type Vec3 } from './vec.ts';

const RAD = Math.PI / 180;

/** Metres in a degree of latitude — and of longitude at the equator. */
export const METRES_PER_DEGREE = ((earth.diameterKm * 1000) / 2) * RAD;

/**
 * A point of the globe of radius one. The north pole is up (+y); longitude 0 faces +x and longitude 90° east
 * faces −z: so a map of the Earth whose left edge is longitude −180° and whose top is the north pole lies on the
 * globe right way round (src/ui/globe-map.test.ts checks it against the globe the screen draws).
 */
export function toGlobe(lat: number, lon: number): Vec3 {
  const la = lat * RAD;
  const lo = lon * RAD;
  return [Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)];
}

/** Latitude and longitude of a direction from the middle of the globe. */
export function fromGlobe(v: Vec3): { lat: number; lon: number } {
  const n = normalize(v);
  return { lat: Math.asin(Math.max(-1, Math.min(1, n[1]))) / RAD, lon: Math.atan2(-n[2], n[0]) / RAD };
}

/** Where a point of the map of the Earth is: across (0 — longitude −180°, 1 — 180°) and down (0 — north pole). */
export function mapPoint(lat: number, lon: number): { u: number; v: number } {
  return { u: (lon + 180) / 360, v: (90 - lat) / 180 };
}

/** The angle between two places, radians. */
export function angleBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  return Math.acos(Math.max(-1, Math.min(1, dot(toGlobe(a.lat, a.lon), toGlobe(b.lat, b.lon)))));
}

/**
 * Metres east and north of `origin` — on a plane that touches the Earth there, which over a few kilometres differs
 * from the curved ground by far less than the sources' own uncertainty.
 */
export function localMetres(at: { lat: number; lon: number }, origin: { lat: number; lon: number }): { east: number; north: number } {
  return {
    east: (at.lon - origin.lon) * METRES_PER_DEGREE * Math.cos(origin.lat * RAD),
    north: (at.lat - origin.lat) * METRES_PER_DEGREE,
  };
}
