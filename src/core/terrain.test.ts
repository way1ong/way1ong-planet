import { describe, expect, it } from 'vitest';
import { PLANET } from '../config.ts';
import { duneShare, groundHeight } from './terrain.ts';

const dunes = PLANET.places.giza.dunes;

describe('the ground of a place', () => {
  it('is flat where the monuments stand', () => {
    for (const [x, z] of [[0, 0], [313, -350], [-254, 390], [700, 760], [dunes.flatRadiusM * 0.7, -dunes.flatRadiusM * 0.7]] as const) {
      expect(groundHeight(x, z, dunes)).toBe(0);
    }
  });
  it('rises into dunes no higher than their height, and fades out again at the edge of the drawn ground', () => {
    let highest = 0;
    for (let i = 0; i < 4000; i++) {
      const angle = (i * 2.399963) % (2 * Math.PI);
      const r = dunes.flatRadiusM + ((i * 37) % (dunes.edgeM - dunes.flatRadiusM));
      const h = groundHeight(Math.cos(angle) * r, Math.sin(angle) * r, dunes);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThanOrEqual(dunes.amplitudeM);
      highest = Math.max(highest, h);
    }
    expect(highest).toBeGreaterThan(dunes.amplitudeM * 0.5);
    expect(duneShare(dunes.edgeM, dunes)).toBe(0);
  });
  it('changes smoothly: a few metres aside, the height barely differs', () => {
    const r = dunes.flatRadiusM + dunes.rampM + 200;
    for (let a = 0; a < 6.28; a += 0.1) {
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      expect(Math.abs(groundHeight(x + 2, z, dunes) - groundHeight(x, z, dunes))).toBeLessThan(dunes.amplitudeM * 0.1);
    }
  });
  it('is the same every time', () => {
    expect(groundHeight(2100, -1700, dunes)).toBe(groundHeight(2100, -1700, dunes));
  });
});
