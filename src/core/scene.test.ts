import { describe, expect, it } from 'vitest';
import { PLANET } from '../config.ts';
import { PLACES } from './places.ts';
import { firstView, fromMiddle, gapTo, holdSpeed, inside, lookDirection, moveBy, sceneFlightAt, solidsOf, turnView, visitView, type FreeView, type Solid } from './scene.ts';
import { length, sub } from './vec.ts';

const S = PLANET.scene;
const solids = solidsOf(PLACES.giza);
const pyramid: Solid = { id: 'test', x: 0, z: 0, halfX: 100, halfZ: 100, height: 120, top: 120, casingAtTop: false };

describe('the solid of a pyramid', () => {
  it('holds its middle and its apex, not what lies beside it or over it', () => {
    expect(inside([0, 1, 0], pyramid)).toBe(true);
    expect(inside([0, 119.9, 0], pyramid)).toBe(true);
    expect(inside([0, 121, 0], pyramid)).toBe(false);
    expect(inside([101, 1, 0], pyramid)).toBe(false);
    expect(inside([60, 60, 0], pyramid)).toBe(false);
    expect(inside([40, 60, 0], pyramid)).toBe(true);
  });
  it('ends at its top now when its top is gone', () => {
    const cut: Solid = { ...pyramid, top: 100 };
    expect(inside([0, 99, 0], cut)).toBe(true);
    expect(inside([0, 101, 0], cut)).toBe(false);
    expect(gapTo([0, 130, 0], cut)).toBe(30);
  });
  it('grows by the margin', () => {
    expect(inside([101, 1, 0], pyramid, 3)).toBe(true);
    expect(inside([0, 122, 0], pyramid, 3)).toBe(true);
    expect(inside([0, 130, 0], pyramid, 3)).toBe(false);
  });
  it('measures the gap to it', () => {
    expect(gapTo([0, 10, 0], pyramid)).toBe(0);
    expect(gapTo([130, 0, 0], pyramid)).toBe(30);
    expect(gapTo([0, 150, 0], pyramid)).toBe(30);
  });
});

describe('free flight in a place', () => {
  const start: FreeView = { at: [400, 2, 0], yaw: -Math.PI / 2, pitch: 0 };
  it('looks north at a bearing of zero and east at a quarter turn', () => {
    const north = lookDirection({ yaw: 0, pitch: 0 });
    expect(north[2]).toBeCloseTo(-1, 12);
    expect(lookDirection({ yaw: Math.PI / 2, pitch: 0 })[0]).toBeCloseTo(1, 12);
    expect(lookDirection({ yaw: 0, pitch: 0.5 })[1]).toBeGreaterThan(0);
  });
  it('turns against the finger', () => {
    expect(turnView(start, 0.1, 0).yaw).toBeLessThan(start.yaw);
    expect(turnView(start, 0, 0.1).pitch).toBeGreaterThan(start.pitch);
  });
  it('flies straight at a pyramid and stops before it, never inside', () => {
    let v = start;
    for (let i = 0; i < 200; i++) {
      v = moveBy(v, 25, [pyramid]);
      expect(inside(v.at, pyramid, S.clearM - 0.01)).toBe(false);
    }
    expect(v.at[0]).toBeGreaterThan(pyramid.halfX);
    expect(v.at[0]).toBeLessThan(pyramid.halfX + 3 * S.clearM);
  });
  it('keeps over the dunes as over flat ground', () => {
    const dune = (x: number) => (x > 600 ? 12 : 0);
    const down = moveBy({ at: [700, 20, 0], yaw: 0, pitch: -Math.PI / 2 + 0.1 }, 100, [], dune);
    expect(down.at[1]).toBe(12 + S.eyeM);
  });
  it('keeps over the ground, under the ceiling and within the place', () => {
    const down = moveBy({ at: [500, 10, 500], yaw: 0, pitch: -Math.PI / 2 + 0.1 }, 100, []);
    expect(down.at[1]).toBe(S.eyeM);
    const up = moveBy({ at: [500, 10, 500], yaw: 0, pitch: Math.PI / 2 - 0.1 }, 1e6, []);
    expect(up.at[1]).toBe(S.ceilingM);
    const away = moveBy({ at: [0, 10, 3000], yaw: Math.PI, pitch: 0 }, 1e5, []);
    expect(fromMiddle(away.at)).toBeCloseTo(S.farM, 6);
  });
  it('goes slower near a monument than out in the desert', () => {
    expect(holdSpeed([pyramid.halfX + 5, 2, 0], [pyramid])).toBeLessThan(holdSpeed([pyramid.halfX + 2000, 2, 0], [pyramid]));
    expect(holdSpeed([pyramid.halfX + 1, 2, 0], [pyramid])).toBe(S.minSpeedM);
  });
});

describe('the views of Giza', () => {
  it('starts outside every pyramid, over the ground, within the place', () => {
    const v = firstView(PLANET.places.giza);
    for (const s of solids) expect(inside(v.at, s, S.clearM), s.id).toBe(false);
    expect(v.at[1]).toBeGreaterThanOrEqual(S.eyeM);
    expect(fromMiddle(v.at)).toBeLessThanOrEqual(S.farM);
  });
  it('shows every pyramid at the first look, even on an upright phone (the view is narrowest from side to side)', () => {
    const v = firstView(PLANET.places.giza);
    const half = ((S.fovDeg / 2) * Math.PI) / 180;
    for (const s of solids) {
      const bearing = Math.atan2(s.x - v.at[0], -(s.z - v.at[2]));
      const off = ((((bearing - v.yaw) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      expect(Math.abs(off), s.id).toBeLessThan(half * 0.95);
    }
  });
  it('flies to each pyramid to a point outside all of them, looking at it', () => {
    for (const s of solids) {
      const v = visitView(s);
      for (const other of solids) expect(inside(v.at, other, S.clearM), `${s.id} by ${other.id}`).toBe(false);
      const toIt = sub([s.x, s.top * S.visit.lookShare, s.z], v.at);
      const dir = lookDirection(v);
      const cos = (dir[0] * toIt[0] + dir[1] * toIt[1] + dir[2] * toIt[2]) / length(toIt);
      expect(cos).toBeCloseTo(1, 9);
    }
  });
  it('a flight starts at one view, ends at the other and turns the short way', () => {
    const from: FreeView = { at: [0, 10, 0], yaw: 3, pitch: 0 };
    const to: FreeView = { at: [100, 10, 0], yaw: -3, pitch: 0.2 };
    const f = { from, to, startedAt: 0, durationMs: 100 };
    expect(sceneFlightAt(f, 0).view.at).toEqual(from.at);
    const end = sceneFlightAt(f, 100);
    expect(end.done).toBe(true);
    expect(end.view.at[0]).toBeCloseTo(100, 9);
    const mid = sceneFlightAt(f, 50).view.yaw;
    expect(Math.abs(mid)).toBeGreaterThan(3);
  });
});
