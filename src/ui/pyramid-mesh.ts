// A pyramid as it stands now, drawn in the app's style: the masonry in steps (drawn `stepM` high — a decoration, not
// the courses counted), the top cut where the pyramid now ends, the smooth casing on the top where the source says some
// is left. The steps keep within the solid the free flight keeps out of (src/core/scene.ts), so what is seen and what
// stops the camera agree. Each step's stone is a little lighter or darker than the next, the same on every visit.
import * as THREE from 'three';
import type { Solid } from '../core/scene.ts';

export interface PyramidLook {
  /** How high a drawn step is, metres. */
  stepM: number;
  /** The share of its height now the casing covers on a pyramid that keeps some (the source gives no number). */
  casingShare: number;
  stone: THREE.Color;
  shade: THREE.Color;
  casing: THREE.Color;
}

/** A number in 0…1 for a step of a pyramid: the same step, the same number. */
function shadeOf(id: string, step: number): number {
  let h = 2166136261;
  for (const c of `${id}:${step}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967295;
}

export function pyramidMesh(s: Solid, look: PyramidLook, material: THREE.Material): THREE.Mesh {
  const positions: number[] = [];
  const colours: number[] = [];
  // Half the sides of the faces' envelope at a height: they meet at the apex, where the pyramid was built to end.
  const half = (y: number): [number, number] => [s.halfX * (1 - y / s.height), s.halfZ * (1 - y / s.height)];
  const colour = new THREE.Color();
  const quad = (a: number[], b: number[], c: number[], d: number[]) => {
    // two triangles a-b-c and a-c-d, counter-clockwise seen from outside
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) colours.push(colour.r, colour.g, colour.b);
  };
  /** A ring of four faces round the middle: from the outer box at height y0 to the inner box at height y1. */
  const ring = (y0: number, [ox, oz]: [number, number], y1: number, [ix, iz]: [number, number]) => {
    const { x, z } = s;
    // south, east, north, west
    quad([x - ox, y0, z + oz], [x + ox, y0, z + oz], [x + ix, y1, z + iz], [x - ix, y1, z + iz]);
    quad([x + ox, y0, z + oz], [x + ox, y0, z - oz], [x + ix, y1, z - iz], [x + ix, y1, z + iz]);
    quad([x + ox, y0, z - oz], [x - ox, y0, z - oz], [x - ix, y1, z - iz], [x + ix, y1, z - iz]);
    quad([x - ox, y0, z - oz], [x - ox, y0, z + oz], [x - ix, y1, z + iz], [x - ix, y1, z - iz]);
  };

  // Where the steps end: at the top now, or lower where the casing begins.
  const casingFrom = s.casingAtTop ? s.top * (1 - look.casingShare) : s.top;
  const steps = Math.max(1, Math.round(casingFrom / look.stepM));
  const step = casingFrom / steps;
  for (let k = 0; k < steps; k++) {
    const y0 = k * step;
    const y1 = y0 + step;
    // A step stands at the envelope halfway up it: half of it a little out, half a little in.
    const box = half((y0 + y1) / 2);
    colour.copy(look.stone).lerp(look.shade, 0.06 + 0.22 * shadeOf(s.id, k));
    // its upright face, then its flat top over to the next step (or to the casing, or to the flat top)
    ring(y0, box, y1, box);
    const next = k + 1 < steps ? half((y1 + y1 + step) / 2) : s.casingAtTop || s.top < s.height ? half(y1) : ([0, 0] as [number, number]);
    colour.offsetHSL(0, 0, 0.04);
    ring(y1, box, y1, next);
  }

  // The casing: smooth faces from where the steps end up to the top now, and a small flat top if the apex is gone.
  if (s.casingAtTop) {
    colour.copy(look.casing);
    ring(casingFrom, half(casingFrom), s.top, half(s.top));
  }
  if (s.top < s.height) {
    const [hx, hz] = half(s.top);
    colour.copy(s.casingAtTop ? look.casing : look.stone);
    quad([s.x - hx, s.top, s.z + hz], [s.x + hx, s.top, s.z + hz], [s.x + hx, s.top, s.z - hz], [s.x - hx, s.top, s.z - hz]);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = s.id;
  return mesh;
}
