import { describe, expect, it } from 'vitest';
import { PLANET } from '../config.ts';
import { angleBetween } from './geo.ts';
import { above, clampDistance, facing, globeFlightAt, turnGlobe, wrapLon, zoomGlobe, type GlobeView } from './globe.ts';

const G = PLANET.globe;
const start: GlobeView = { lat: G.start.lat, lon: G.start.lon, distance: G.start.distance };

describe('turning and bringing nearer', () => {
  it('moves the camera against the finger: a drag to the right shows what lies west', () => {
    const turned = turnGlobe(start, 0.1, 0);
    expect(turned.lon).toBeLessThan(start.lon);
    expect(turned.lat).toBe(start.lat);
    expect(turnGlobe(start, 0, 0.1).lat).toBeGreaterThan(start.lat);
  });
  it('turns slower the nearer the camera is', () => {
    const far = turnGlobe({ ...start, distance: 4 }, 0.1, 0);
    const near = turnGlobe({ ...start, distance: 1.3 }, 0.1, 0);
    expect(Math.abs(near.lon - start.lon)).toBeLessThan(Math.abs(far.lon - start.lon) / 5);
  });
  it('never goes over a pole and keeps longitude within −180…180', () => {
    expect(turnGlobe(start, 0, 50).lat).toBe(G.maxLatDeg);
    expect(turnGlobe(start, 0, -50).lat).toBe(-G.maxLatDeg);
    expect(wrapLon(190)).toBe(-170);
    expect(wrapLon(-190)).toBe(170);
    expect(wrapLon(180)).toBe(-180);
  });
  it('keeps the camera between the nearest and the farthest', () => {
    expect(zoomGlobe(start, 0.001).distance).toBe(G.closest);
    expect(zoomGlobe(start, 1000).distance).toBe(G.farthest);
    expect(clampDistance(3)).toBe(3);
    // nearer by the height over the ground, not by the distance from the middle
    expect(zoomGlobe({ ...start, distance: 3 }, 0.5).distance).toBeCloseTo(2, 12);
  });
  it('knows which side of the globe faces the camera', () => {
    const view = above({ lat: 30, lon: 31 }, 2);
    expect(facing(view, { lat: 30, lon: 31 })).toBeCloseTo(1, 9);
    expect(facing(view, { lat: -30, lon: -149 })).toBeLessThan(0);
  });
});

describe('a flight to a place', () => {
  const giza = { lat: 29.976, lon: 31.130972 };
  const to = above(giza, G.arrive);
  const flight = { from: start, to, startedAt: 0, durationMs: 1000 };
  it('starts where the camera was and ends right above the place', () => {
    const first = globeFlightAt(flight, 0);
    expect(first.lat).toBeCloseTo(start.lat, 9);
    expect(first.lon).toBeCloseTo(start.lon, 9);
    expect(first.distance).toBeCloseTo(start.distance, 9);
    const last = globeFlightAt(flight, 1000);
    expect(last.lat).toBeCloseTo(giza.lat, 9);
    expect(last.lon).toBeCloseTo(giza.lon, 9);
    expect(last.distance).toBeCloseTo(G.arrive, 9);
  });
  it('goes the short way round and never comes down to the ground on the way', () => {
    let travelled = 0;
    let before = globeFlightAt(flight, 0);
    for (let ms = 10; ms <= 1000; ms += 10) {
      const now = globeFlightAt(flight, ms);
      travelled += angleBetween(before, now);
      expect(now.distance).toBeGreaterThan(1);
      before = now;
    }
    expect(travelled).toBeCloseTo(angleBetween(start, giza), 3);
  });
  it('rises on a long way', () => {
    const across = { from: above({ lat: 0, lon: -120 }, 1.5), to: above({ lat: 0, lon: 30 }, 1.5), startedAt: 0, durationMs: 1000 };
    expect(globeFlightAt(across, 500).distance).toBeGreaterThan(1.5);
  });
});
