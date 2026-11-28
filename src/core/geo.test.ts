import { describe, expect, it } from 'vitest';
import earth from '../data/earth.json';
import { angleBetween, fromGlobe, localMetres, mapPoint, METRES_PER_DEGREE, toGlobe } from './geo.ts';

const close = (a: readonly number[], b: readonly number[]) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i] ?? NaN, 9));

describe('points of the globe', () => {
  it('puts the poles up and down, longitude 0 to +x and 90° east to −z', () => {
    close(toGlobe(90, 0), [0, 1, 0]);
    close(toGlobe(-90, 0), [0, -1, 0]);
    close(toGlobe(0, 0), [1, 0, 0]);
    close(toGlobe(0, 90), [0, 0, -1]);
    close(toGlobe(0, -90), [0, 0, 1]);
  });
  it('turns a point back into its latitude and longitude', () => {
    for (const [lat, lon] of [[29.97915, 31.13422], [-33.9, 151.2], [64.1, -21.9], [0, 179.9]] as const) {
      const back = fromGlobe(toGlobe(lat, lon));
      expect(back.lat).toBeCloseTo(lat, 9);
      expect(back.lon).toBeCloseTo(lon, 9);
    }
  });
  it('finds a place on the map of the Earth: the left edge is −180°, the top is the north pole', () => {
    expect(mapPoint(90, -180)).toEqual({ u: 0, v: 0 });
    expect(mapPoint(0, 0)).toEqual({ u: 0.5, v: 0.5 });
    expect(mapPoint(-90, 180)).toEqual({ u: 1, v: 1 });
  });
  it('measures the angle between places', () => {
    expect(angleBetween({ lat: 0, lon: 0 }, { lat: 0, lon: 90 })).toBeCloseTo(Math.PI / 2, 12);
    expect(angleBetween({ lat: 90, lon: 0 }, { lat: -90, lon: 0 })).toBeCloseTo(Math.PI, 12);
  });
});

describe('metres around a place', () => {
  it('takes a degree of latitude from the size of the Earth in NASA’s fact sheet', () => {
    expect(METRES_PER_DEGREE).toBeCloseTo((earth.diameterKm * 1000 * Math.PI) / 360, 6);
    expect(localMetres({ lat: 31, lon: 31 }, { lat: 30, lon: 31 }).north).toBeCloseTo(METRES_PER_DEGREE, 6);
  });
  it('shortens a degree of longitude towards the poles', () => {
    const at60 = localMetres({ lat: 60, lon: 1 }, { lat: 60, lon: 0 }).east;
    expect(at60).toBeCloseTo(METRES_PER_DEGREE / 2, 6);
  });
});
