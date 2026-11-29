// The ground of a place (a decoration, said so in the card): flat where the monuments stand, rising into soft dunes
// farther out. One height for every point, the same for the picture and for the free flight, so the camera never
// goes under the sand it sees. Numbers that look random but are the same every time: a place looks alike on every visit.

/** How the ground of a place is shaped (src/config.ts), metres. */
export interface Dunes {
  /** Flat within this distance of the place's middle. */
  flatRadiusM: number;
  /** Over this distance beyond it the dunes rise to their full height. */
  rampM: number;
  /** The highest a dune rises over the flat ground. */
  amplitudeM: number;
  /** How far apart the dunes lie. */
  wavelengthM: number;
  /** The dunes fade out again towards this distance, where the drawn ground ends. */
  edgeM: number;
}

/** A number in 0…1 for a corner of the grid: the same corner, the same number. */
function hash(ix: number, iz: number): number {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

/** Smooth noise in 0…1: the grid corners' numbers blended smoothly across each square. */
function noise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/** How much of the dunes' height there is at a distance from the middle: none on the flat, all past the ramp. */
export function duneShare(distance: number, d: Dunes): number {
  const rise = smooth((distance - d.flatRadiusM) / d.rampM);
  const fade = 1 - smooth((distance - (d.edgeM - d.rampM)) / d.rampM);
  return rise * fade;
}

/** The height of the ground at a point, metres over the flat ground (x east, z south of the middle). */
export function groundHeight(x: number, z: number, d: Dunes): number {
  const share = duneShare(Math.hypot(x, z), d);
  if (share <= 0) return 0;
  // Dunes run long across the wind: stretched along one direction, with a smaller ripple of dunes on top.
  const u = x / d.wavelengthM;
  const v = z / (d.wavelengthM * 2.2);
  const big = noise(u + 0.37 * v, v);
  const small = noise(u * 2.7 + 11.3, v * 2.7 - 4.1);
  return share * d.amplitudeM * (0.75 * big + 0.25 * small);
}
