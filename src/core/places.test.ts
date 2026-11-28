// The model is built from the sources' numbers: here they are checked against one another, as the sources give them.
import { describe, expect, it } from 'vitest';
import data from '../data/places.json';
import { builtHeight, degrees, PLACES, PLACE_IDS, slopeDeg, SOURCES } from './places.ts';
import { solidsOf } from './scene.ts';

const giza = PLACES.giza;
const byId = (id: string) => {
  const m = giza.monuments.find((x) => x.id === id);
  if (!m) throw new Error(id);
  return m;
};

describe('the data of the places', () => {
  it('names a source for every number, and every source has an address of a fixed version and a date', () => {
    for (const id of PLACE_IDS) {
      expect(SOURCES[PLACES[id].about]).toBeDefined();
      for (const m of PLACES[id].monuments) {
        for (const n of [m.at, m.base, m.height, m.heightNow, m.slope, m.built]) if (n) expect(SOURCES[n.from], `${m.id}`).toBeDefined();
        expect(SOURCES[m.article]).toBeDefined();
      }
    }
    for (const [key, s] of Object.entries(data.sources)) {
      expect(s.read, key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (key !== 'wikidata') expect(s.url, key).toMatch(/[?&]oldid=\d+$/);
    }
  });
});

describe('the pyramids of Giza, against their sources', () => {
  it('Khufu: the height when built agrees with the base and the slope the article gives', () => {
    const k = byId('khufu');
    expect(slopeDeg(builtHeight(k).m, k.base.value[0])).toBeCloseTo(degrees(k.slope?.value ?? [0, 0, 0]), 1);
  });
  it('Khafre: the height worked out from the base and the slope is more than its height now', () => {
    const k = byId('khafre');
    const built = builtHeight(k);
    expect(built.workedOut).toBe(true);
    expect(built.m).toBeGreaterThan(k.heightNow?.value ?? Infinity);
  });
  it('Menkaure: the slope the article gives lies between the slopes of its two unequal sides', () => {
    const m = byId('menkaure');
    const h = builtHeight(m).m;
    const [a, b] = m.base.value.map((side) => slopeDeg(h, side)).sort((x, y) => x - y);
    const said = degrees(m.slope?.value ?? [0, 0, 0]);
    expect(said).toBeGreaterThan(a ?? Infinity);
    expect(said).toBeLessThan(b ?? -Infinity);
  });
  it('the heights now are lower than when built', () => {
    for (const m of giza.monuments) if (m.heightNow) expect(m.heightNow.value).toBeLessThan(builtHeight(m).m);
  });
  it('Khafre stands in the middle of the three, as the article says, and no two bases overlap', () => {
    const solids = solidsOf(giza);
    const [khufu, khafre, menkaure] = ['khufu', 'khafre', 'menkaure'].map((id) => solids.find((s) => s.id === id));
    if (!khufu || !khafre || !menkaure) throw new Error('missing');
    const along = (s: { x: number; z: number }) => (s.x - menkaure.x) * (khufu.x - menkaure.x) + (s.z - menkaure.z) * (khufu.z - menkaure.z);
    expect(along(khafre)).toBeGreaterThan(0);
    expect(along(khafre)).toBeLessThan(along(khufu));
    for (const a of solids) {
      for (const b of solids) {
        if (a === b) continue;
        const apart = Math.abs(a.x - b.x) >= a.halfX + b.halfX || Math.abs(a.z - b.z) >= a.halfZ + b.halfZ;
        expect(apart, `${a.id} ${b.id}`).toBe(true);
      }
    }
  });
});
