// DRAFT, not yet in the scene: the owner decides whether it goes in (docs/STATUS.md, step 4a); until then nothing
// imports this module and the build leaves it out.
//
// A draft of the Great Sphinx: a lying lion with a human head in a headdress. Its length, width and height are the
// source's (Wikipedia, the article's infobox); the shape of the body, the paws, the neck and the head is drawn by eye
// from the photos of way1ong.eu and is an approximation — a decoration, said so in the card. The body is one smooth
// form drawn through a row of cross-sections, the paws are long rounded blocks, the head is a headdress with a flat
// face and ears in front; light enough for a phone.
import * as THREE from 'three';

/** The Sphinx's size from the source, metres, and where the middle of its length stands in the scene (x east, z south). */
export interface SphinxSize {
  length: number;
  width: number;
  height: number;
  x: number;
  z: number;
}

/**
 * The shape by eye (C), in shares: along the body from the rear (0) to the tips of the paws (1), up from the ground
 * (0) to the top of the head (1), across from the middle line (1 is half the whole width).
 * The body: at each point along it, how high its back is and how far its side is from the middle.
 */
const BODY: [number, number, number][] = [
  [0.0, 0.04, 0.35],
  [0.025, 0.3, 0.75],
  [0.07, 0.46, 0.92],
  [0.15, 0.5, 0.98],
  [0.3, 0.5, 0.95],
  [0.48, 0.51, 0.93],
  [0.6, 0.56, 0.95],
  [0.67, 0.58, 0.92],
  [0.735, 0.52, 0.84],
  [0.775, 0.4, 0.72],
  [0.795, 0.16, 0.5],
  [0.805, 0.03, 0.3],
];
/** How boxy the body's cross-section is: 2 is an ellipse, more is nearer a rectangle with round corners (C). */
const BOXY = 3;
const PAWS = { from: 0.56, to: 1.0, height: 0.2, width: 0.19, apart: 0.17 };
const NECK = { at: 0.69, bottom: 0.45, top: 0.72, along: 0.05, across: 0.15 };
const HEAD = {
  // the headdress: from its back to its front, from the lower ends of its lappets to its top
  from: 0.63,
  to: 0.75,
  bottom: 0.56,
  top: 1.0,
  topWidth: 0.26,
  bottomWidth: 0.46,
  // the face on its front: from the chin to the brow, how wide, how far it stands out
  chin: 0.68,
  brow: 0.9,
  faceWidth: 0.2,
  faceOut: 0.018,
  // the ears beside the face
  ear: 0.81,
};

/** A value along the body, smoothly between the points of a row. */
function along(row: [number, number, number][], u: number, k: 1 | 2): number {
  const i = Math.max(0, row.findIndex((p, j) => u <= p[0] || j === row.length - 1) - 1);
  const a = row[i] as [number, number, number];
  const b = row[Math.min(row.length - 1, i + 1)] as [number, number, number];
  const t = b[0] === a[0] ? 0 : Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0])));
  const s = t * t * (3 - 2 * t);
  return a[k] + (b[k] - a[k]) * s;
}

/** The body: rings of rounded-box cross-sections along it, joined into one surface, closed at both ends. */
function body(L: number, H: number, W: number): THREE.BufferGeometry {
  const rings = 64;
  const around = 32;
  const from = BODY[0]?.[0] ?? 0;
  const to = BODY[BODY.length - 1]?.[0] ?? 1;
  const positions: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rings; r++) {
    const u = from + ((to - from) * r) / rings;
    const top = along(BODY, u, 1) * H;
    const side = (along(BODY, u, 2) * W) / 2;
    // the middle of the section a little under half its height: the bottom lies a little under the ground
    const middle = top * 0.45;
    const up = top - middle;
    for (let a = 0; a < around; a++) {
      const angle = (a / around) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const z = side * Math.sign(c) * Math.abs(c) ** (2 / BOXY);
      const y = middle + up * Math.sign(s) * Math.abs(s) ** (2 / BOXY);
      positions.push(u * L, y, z);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let a = 0; a < around; a++) {
      const p = r * around + a;
      const q = r * around + ((a + 1) % around);
      index.push(p, p + around, q, q, p + around, q + around);
    }
  }
  // The two ends: a point in the middle of each end ring.
  const ends = [0, rings].map((r) => {
    const u = from + ((to - from) * r) / rings;
    positions.push(u * L, along(BODY, u, 1) * H * 0.45, 0);
    return positions.length / 3 - 1;
  });
  for (let a = 0; a < around; a++) {
    const next = (a + 1) % around;
    index.push(ends[0] as number, a, next);
    index.push(ends[1] as number, rings * around + next, rings * around + a);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A long block with rounded ends and edges, lying along x: from `from` to `to`, `height` high, `width` wide. */
function roundedBlock(from: number, to: number, height: number, width: number): THREE.BufferGeometry {
  const r = Math.min(height, width) / 2;
  const capsule = new THREE.CapsuleGeometry(r, Math.max(0.1, to - from - 2 * r), 8, 16);
  // A capsule stands along y: lay it along x, then stretch it to the block's height and width.
  capsule.rotateZ(Math.PI / 2);
  capsule.scale(1, height / (2 * r), width / (2 * r));
  capsule.translate((from + to) / 2, height / 2, 0);
  return capsule;
}

/** The headdress: its front outline (across, up) — narrow at the top, wide at the lappets — taken back along the body. */
function headdress(L: number, H: number, W: number): THREE.BufferGeometry {
  const h = HEAD;
  const top = h.top * H;
  const bottom = h.bottom * H;
  const half = (h.topWidth / 2) * W;
  const low = (h.bottomWidth / 2) * W;
  const shape = new THREE.Shape();
  shape.moveTo(-low, bottom);
  shape.lineTo(low, bottom);
  // the side of the lappet rises, then the cloth swells out over the ear and rounds over the top
  shape.bezierCurveTo(low, bottom + (top - bottom) * 0.35, half * 1.35, top - (top - bottom) * 0.25, half, top - 0.6);
  shape.quadraticCurveTo(0, top + 0.6, -half, top - 0.6);
  shape.bezierCurveTo(-half * 1.35, top - (top - bottom) * 0.25, -low, bottom + (top - bottom) * 0.35, -low, bottom);
  const depth = (h.to - h.from) * L;
  const bevel = 1;
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelSegments: 3, curveSegments: 10 });
  // Drawn across (x) and up (y), taken along z: turn it so it runs along the body, its front at `to`.
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(h.to * L - bevel, 0, 0);
  // From the side the headdress slopes down and narrows towards its back, as the cloth falls behind the head.
  const position = geometry.getAttribute('position');
  const mid = (bottom + top) / 2;
  for (let i = 0; i < position.count; i++) {
    const t = Math.min(1, Math.max(0, (position.getX(i) - h.from * L) / ((h.to - h.from) * L)));
    const y = position.getY(i);
    // the top falls towards the back; the lappets reach down in front and end higher behind the ears
    if (y > mid) position.setY(i, mid + (y - mid) * (0.62 + 0.38 * t));
    else position.setY(i, mid - (mid - y) * (0.45 + 0.55 * t));
    position.setZ(i, position.getZ(i) * (0.72 + 0.28 * t));
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function sphinxMesh(size: SphinxSize, material: THREE.Material): THREE.Group {
  const { length: L, width: W, height: H } = size;
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  add(body(L, H, W));

  // The front paws, side by side, a little apart.
  for (const side of [-1, 1]) {
    const paw = roundedBlock(PAWS.from * L, PAWS.to * L, PAWS.height * H, PAWS.width * W);
    paw.translate(0, 0, side * W * (PAWS.apart / 2 + PAWS.width / 2));
    add(paw);
  }

  // The neck: a short thick column from the shoulders up under the head.
  const neck = new THREE.CylinderGeometry(1, 1.1, (NECK.top - NECK.bottom) * H, 24);
  neck.scale(NECK.along * L, 1, NECK.across * W);
  neck.translate(NECK.at * L, ((NECK.top + NECK.bottom) / 2) * H, 0);
  add(neck);

  add(headdress(L, H, W));

  // The face: flat, standing out a little from the front of the headdress, from the chin up to the brow.
  const face = new THREE.SphereGeometry(1, 32, 20);
  face.scale(HEAD.faceOut * L, ((HEAD.brow - HEAD.chin) / 2) * H, (HEAD.faceWidth / 2) * W);
  face.translate(HEAD.to * L - 0.3, ((HEAD.brow + HEAD.chin) / 2) * H, 0);
  add(face);
  // The band of the headdress over the brow, a little proud of it, across the front.
  const band = new THREE.BoxGeometry(0.012 * L, 0.035 * H, HEAD.topWidth * W * 1.05);
  band.translate(HEAD.to * L, (HEAD.brow + 0.02) * H, 0);
  add(band);
  // The ears, one each side of the face.
  for (const side of [-1, 1]) {
    const ear = new THREE.SphereGeometry(1, 16, 12);
    ear.scale(0.5, 1.4, 0.45);
    ear.translate(HEAD.to * L - 0.8, HEAD.ear * H, side * ((HEAD.faceWidth / 2) * W + 0.6));
    add(ear);
  }

  // The whole: its rear at the west end, facing east (+x), the middle of its length at the given place.
  group.position.set(size.x - L / 2, 0, size.z);
  group.name = 'sphinx';
  return group;
}
