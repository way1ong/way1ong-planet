// Free flight in a place: the camera stands at a point, metres from the place's middle (x east, y up, z south), looks
// where the person turns it and moves along its line of sight. It keeps over the ground, out of every monument and
// within the place; a step is a share of the gap to the nearest monument, so the same press crosses the open desert
// quickly and creeps up to a pyramid slowly.
import { PLANET } from '../config.ts';
import { builtHeight, middleOf, type Monument, type Place } from './places.ts';
import { localMetres } from './geo.ts';
import { add, length, lerp, scale, sub, type Vec3 } from './vec.ts';

const RAD = Math.PI / 180;
const S = PLANET.scene;

/**
 * A pyramid in the scene: the middle of its base (x east, z south), half its sides along x and z, its height when it was
 * built (where its faces would meet) and its top now (lower when its top is gone).
 */
export interface Solid {
  id: string;
  x: number;
  z: number;
  halfX: number;
  halfZ: number;
  height: number;
  top: number;
  /** The smooth casing is still at its top (the source says so). */
  casingAtTop: boolean;
}

/** The height of the ground at a point (x east, z south), metres; flat ground — zero everywhere. */
export type Ground = (x: number, z: number) => number;
const flat: Ground = () => 0;

/** The monuments of a place as solids in the place's metres; their sides lie along the cardinal directions. */
export function solidsOf(place: Place): Solid[] {
  const origin = middleOf(place);
  return place.monuments.map((m: Monument) => {
    const { east, north } = localMetres(m.at, origin);
    const height = builtHeight(m).m;
    return { id: m.id, x: east, z: -north, halfX: m.base.value[0] / 2, halfZ: m.base.value[1] / 2, height, top: m.heightNow?.value ?? height, casingAtTop: m.casingAtTop !== null };
  });
}

/**
 * Is a point inside the solid, or nearer than `margin` metres to one of its faces? Each face is a plane through an
 * edge of the base and the apex; the point is inside when it lies behind all four (each moved out by the margin).
 */
export function inside(p: Vec3, s: Solid, margin = 0): boolean {
  if (p[1] < -margin || p[1] > s.top + margin) return false;
  const dx = Math.abs(p[0] - s.x);
  const dz = Math.abs(p[2] - s.z);
  const faceX = ((dx - s.halfX) * s.height + p[1] * s.halfX) / Math.hypot(s.height, s.halfX);
  const faceZ = ((dz - s.halfZ) * s.height + p[1] * s.halfZ) / Math.hypot(s.height, s.halfZ);
  return faceX < margin && faceZ < margin;
}

/** How far a point is from a solid's box (its base and its height), metres; zero inside it. */
export function gapTo(p: Vec3, s: Solid): number {
  const dx = Math.max(0, Math.abs(p[0] - s.x) - s.halfX);
  const dz = Math.max(0, Math.abs(p[2] - s.z) - s.halfZ);
  const dy = Math.max(0, p[1] - s.top, -p[1]);
  return Math.hypot(dx, dy, dz);
}

export function nearestSolid(p: Vec3, solids: Solid[]): { solid: Solid; gap: number } | null {
  let best: { solid: Solid; gap: number } | null = null;
  for (const solid of solids) {
    const gap = gapTo(p, solid);
    if (!best || gap < best.gap) best = { solid, gap };
  }
  return best;
}

export interface FreeView {
  /** Where the camera stands, metres from the place's middle. */
  at: Vec3;
  /** Where it looks: the bearing from north, clockwise, and the tilt over the horizon, radians. */
  yaw: number;
  pitch: number;
}

const MAX_PITCH = 85 * RAD;

export function clampPitch(pitch: number): number {
  return Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch));
}

/** The unit direction the camera looks along. */
export function lookDirection(v: Pick<FreeView, 'yaw' | 'pitch'>): Vec3 {
  return [Math.sin(v.yaw) * Math.cos(v.pitch), Math.sin(v.pitch), -Math.cos(v.yaw) * Math.cos(v.pitch)];
}

/** A drag: the picture goes along with the finger, so the view turns the other way. */
export function turnView(v: FreeView, across: number, down: number): FreeView {
  const turn = S.turnDegPerScreen * RAD;
  return { ...v, yaw: v.yaw - across * turn, pitch: clampPitch(v.pitch + down * turn) };
}

/** A point kept over the ground, under the ceiling and within the place. */
function bounded(p: Vec3, ground: Ground): Vec3 {
  const along = Math.hypot(p[0], p[2]);
  const k = along > S.farM ? S.farM / along : 1;
  const x = p[0] * k;
  const z = p[2] * k;
  const y = Math.min(S.ceilingM, Math.max(ground(x, z) + S.eyeM, p[1]));
  return [x, y, z];
}

const blocked = (p: Vec3, solids: Solid[]) => solids.some((s) => inside(p, s, S.clearM));

/**
 * The camera moved by `metres` along its line of sight (below zero — backwards). It stops before a monument rather
 * than slide round it, and keeps over the ground and within the place.
 */
export function moveBy(v: FreeView, metres: number, solids: Solid[], ground: Ground = flat): FreeView {
  const target = bounded(add(v.at, scale(lookDirection(v), metres)), ground);
  if (!blocked(target, solids)) return { ...v, at: target };
  // The farthest share of the move that is still clear: halved until it is found.
  let clear = 0;
  let stop = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (clear + stop) / 2;
    if (blocked(bounded(lerp(v.at, target, mid), ground), solids)) stop = mid;
    else clear = mid;
  }
  return { ...v, at: bounded(lerp(v.at, target, clear), ground) };
}

/** How far a hold moves the camera in a second: a share of the gap to the nearest monument, within limits. */
export function holdSpeed(at: Vec3, solids: Solid[]): number {
  const gap = nearestSolid(at, solids)?.gap ?? S.maxSpeedM;
  return Math.min(S.maxSpeedM, Math.max(S.minSpeedM, gap * S.holdSharePerSecond));
}

/** One step of a key or of the wheel. */
export function stepLength(at: Vec3, solids: Solid[]): number {
  const gap = nearestSolid(at, solids)?.gap ?? S.maxSpeedM;
  return Math.max(S.minSpeedM, gap * S.stepShare);
}

/** The first look in a place (src/config.ts). */
export function firstView(look: { at: { east: number; north: number; up: number }; bearingDeg: number; tiltDeg: number }): FreeView {
  return { at: [look.at.east, look.at.up, -look.at.north], yaw: look.bearingDeg * RAD, pitch: look.tiltDeg * RAD };
}

/** Where the camera goes to see a monument whole: off to one side of it, a little above the ground, looking at it. */
export function visitView(s: Solid): FreeView {
  const b = S.visit.bearingDeg * RAD;
  const away = s.top * S.visit.distance + Math.max(s.halfX, s.halfZ);
  const at: Vec3 = [s.x + Math.sin(b) * away, s.top * S.visit.heightShare, s.z - Math.cos(b) * away];
  const look = sub([s.x, s.top * S.visit.lookShare, s.z], at);
  return { at, yaw: Math.atan2(look[0], -look[2]), pitch: Math.atan2(look[1], Math.hypot(look[0], look[2])) };
}

export interface SceneFlight {
  from: FreeView;
  to: FreeView;
  startedAt: number;
  durationMs: number;
}

/** The turn from one bearing to another the short way round. */
function turnBetween(a: number, b: number): number {
  const d = (((b - a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
  return d;
}

/** The camera during a flight in a place: straight there, turning the short way. */
export function sceneFlightAt(f: SceneFlight, now: number): { view: FreeView; done: boolean } {
  const raw = f.durationMs <= 0 ? 1 : Math.min(1, Math.max(0, (now - f.startedAt) / f.durationMs));
  const t = raw * raw * (3 - 2 * raw);
  const view: FreeView = { at: lerp(f.from.at, f.to.at, t), yaw: f.from.yaw + turnBetween(f.from.yaw, f.to.yaw) * t, pitch: f.from.pitch + (f.to.pitch - f.from.pitch) * t };
  return { view, done: raw >= 1 };
}

/** How far the camera is from the place's middle along the ground, metres. */
export function fromMiddle(at: Vec3): number {
  return length([at[0], 0, at[2]]);
}
