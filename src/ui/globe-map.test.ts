// The map of the Earth lies on the globe the way src/core/geo.ts counts latitude and longitude: the point of the
// ball that three.js draws with a given spot of the map is the point toGlobe() gives for that spot. (Which spots of
// the map are land and which are water was checked once, docs/research/GIZA.md.)
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { mapPoint, toGlobe } from '../core/geo.ts';

it('puts every place of the map where toGlobe() says it is', () => {
  const ball = new THREE.SphereGeometry(1, 128, 64);
  const position = ball.getAttribute('position');
  const uv = ball.getAttribute('uv');
  for (const [lat, lon] of [[29.976, 31.131], [0, 0], [-33.9, 151.2], [64.1, -21.9], [10, -170]] as const) {
    const want = toGlobe(lat, lon);
    let best = 0;
    let bestDistance = Infinity;
    for (let i = 0; i < position.count; i++) {
      const d = Math.hypot(position.getX(i) - want[0], position.getY(i) - want[1], position.getZ(i) - want[2]);
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    }
    const spot = mapPoint(lat, lon);
    // three.js counts the map from the bottom up
    expect(uv.getX(best)).toBeCloseTo(spot.u, 1);
    expect(1 - uv.getY(best)).toBeCloseTo(spot.v, 1);
  }
});
