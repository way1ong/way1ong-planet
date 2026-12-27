// The build stops when the app grows heavier than src/config.ts allows (scripts/pwa.ts): the rule is checked on
// made-up builds here, so a mistake in the counting cannot let a heavy build through unnoticed.
import { expect, it } from 'vitest';
import { oversized, type BuiltFile } from '../scripts/pwa.ts';

const limits = { startKB: 100, placeKB: 20, photoKB: 30 };
const KB = 1024;
const file = (name: string, kb: number, loads: string[] = [], role: BuiltFile['role'] = null): BuiltFile => ({ file: name, bytes: kb * KB, loads, role });

it('counts the start with everything it loads and the map of the Earth', () => {
  const light = [file('assets/index.js', 60, ['assets/three.js', 'assets/index.css'], 'start'), file('assets/three.js', 20), file('assets/index.css', 5), file('assets/earth-abc.jpg', 10)];
  expect(oversized(light, 2 * KB, limits)).toEqual([]);
  const heavy = [...light.slice(0, 3), file('assets/earth-abc.jpg', 20)];
  expect(oversized(heavy, 2 * KB, limits)).toEqual(['what opens at the start: 107 KB, the limit is 100 KB']);
});

it('counts a scene with what only it uses, not with what the start has loaded already', () => {
  const files = [file('assets/index.js', 60, ['assets/three.js'], 'start'), file('assets/three.js', 30), file('assets/scene.js', 15, ['assets/three.js', 'assets/stones.js'], { place: 'giza' }), file('assets/stones.js', 4)];
  expect(oversized(files, 0, limits)).toEqual([]);
  files[3] = file('assets/stones.js', 6);
  expect(oversized(files, 0, limits)).toEqual(['the scene of giza: 21 KB, the limit is 20 KB']);
});

it('weighs each photo on its own', () => {
  const files = [file('assets/index.js', 10, [], 'start'), file('assets/photo-giza-1904.jpg', 31), file('assets/photo-giza-2005.jpg', 29)];
  expect(oversized(files, 0, limits)).toEqual(['assets/photo-giza-1904.jpg: 31 KB, the limit for a photo is 30 KB']);
});
