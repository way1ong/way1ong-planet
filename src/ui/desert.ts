// What surrounds a monument in the desert, all of it a decoration (said so in the card), in the app's style: a sky from
// deep blue overhead to a warm haze at the horizon with a glow round a late-afternoon sun; the same haze softening
// what is far; sand that lies flat round the monuments and rises into soft dunes farther out, lighter on the crests,
// with fine ripples; the sun's shadows, the cool light of the sky and the warm light the sand throws back.
import * as THREE from 'three';
import { PLANET } from '../config.ts';
import { groundHeight, type Dunes } from '../core/terrain.ts';
import type { Stage } from './stage.ts';

const RAD = Math.PI / 180;

/** Numbers that look random but are the same every time: the ripples never change between visits. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Fine ripples in the sand, as a map of which way the surface tilts: wavy lines, drawn once. */
function rippleMap(): THREE.DataTexture {
  const size = 256;
  const random = seeded(29112026);
  // A few waves of different lengths and slight turns make the lines wander like ripples blown by the wind.
  const waves = Array.from({ length: 4 }, () => ({ k: 4 + Math.floor(random() * 5), turn: (random() - 0.5) * 0.6, phase: random() * 6.28, bend: 1 + Math.floor(random() * 3) }));
  const height = (x: number, y: number) => {
    let h = 0;
    for (const w of waves) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      h += Math.sin(w.k * v + w.turn * Math.sin(w.bend * u) * 3 + w.phase);
    }
    return h / waves.length;
  };
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = height(x + 1, y) - height(x - 1, y);
      const dy = height(x, y + 1) - height(x, y - 1);
      const n = new THREE.Vector3(-dx * 2, -dy * 2, 1).normalize();
      const i = (y * size + x) * 4;
      data[i] = Math.round((n.x * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round((n.y * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round((n.z * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The sky as a ball seen from inside: blue overhead, a warm haze down at the horizon, a glow and a disc for the sun. */
function sky(stage: Stage, sun: THREE.Vector3, radius: number): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: stage.tint('--sky-top') },
      middle: { value: stage.tint('--sky-mid') },
      horizon: { value: stage.tint('--sky-horizon') },
      glow: { value: stage.tint('--sun-glow') },
      sun: { value: sun.clone().normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDirection;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vDirection = world.xyz - cameraPosition;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 top;
      uniform vec3 middle;
      uniform vec3 horizon;
      uniform vec3 glow;
      uniform vec3 sun;
      varying vec3 vDirection;
      void main() {
        vec3 d = normalize(vDirection);
        float up = clamp(d.y, 0.0, 1.0);
        // From the warm haze at the horizon through a pale blue to the deep blue overhead: blue and peach mixed
        // straight would only give grey.
        vec3 colour = mix(horizon, middle, smoothstep(0.0, 0.14, up));
        colour = mix(colour, top, smoothstep(0.1, 0.55, up));
        float toSun = max(dot(d, sun), 0.0);
        colour += glow * (0.35 * pow(toSun, 6.0) + 0.6 * pow(toSun, 60.0));
        colour = mix(colour, vec3(1.0, 0.97, 0.9), smoothstep(0.9993, 0.9996, toSun));
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    // The sky keeps its own colours: they are chosen as they should look, not lit.
    toneMapped: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), material);
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  return dome;
}

/** Smooth noise in 0…1 (the same every time): wide patches of lighter and darker sand. */
function patches(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const corner = (a: number, b: number) => {
    let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const top = corner(ix, iz) + (corner(ix + 1, iz) - corner(ix, iz)) * sx;
  const bottom = corner(ix, iz + 1) + (corner(ix + 1, iz + 1) - corner(ix, iz + 1)) * sx;
  return top + (bottom - top) * sz;
}

/** The sand near the monuments: dunes and all, lighter on the crests and darker in the hollows. */
function sand(stage: Stage, dunes: Dunes): THREE.Mesh {
  const size = dunes.edgeM * 2;
  const segments = 220;
  const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  const light = stage.tint('--sand');
  const shade = stage.tint('--sand-shade');
  const colours: number[] = [];
  const colour = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const y = groundHeight(x, z, dunes);
    position.setY(i, y);
    // The hollows a little darker, the crests the colour of the sand in light; wide patches over all of it (C).
    const patch = 0.22 * (patches(x / 160, z / 160) - 0.5) + 0.12 * (patches(x / 45 + 7.1, z / 45 - 3.3) - 0.5);
    colour.copy(shade).lerp(light, Math.min(1, Math.max(0, 0.5 + 0.45 * Math.min(1, y / dunes.amplitudeM + 0.35) + patch)));
    colours.push(colour.r, colour.g, colour.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const ripples = rippleMap();
  // One square of ripples for every 14 metres of ground (C).
  ripples.repeat.set(size / 14, size / 14);
  ripples.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, normalMap: ripples, normalScale: new THREE.Vector2(0.35, 0.35) }));
  ground.receiveShadow = true;
  return ground;
}

/**
 * A desert round the middle of a place, with the sun, the light of the sky and the haze; `reach` — how far from the
 * middle the sun's shadows must fall, metres.
 */
export function desert(stage: Stage, scene: THREE.Scene, dunes: Dunes, reach: number): void {
  const S = PLANET.scene;
  const haze = stage.tint('--sky-horizon');
  scene.background = haze;
  scene.fog = new THREE.Fog(haze, S.farM * 0.35, S.farClipM * 0.3);

  const b = S.sun.bearingDeg * RAD;
  const up = S.sun.heightDeg * RAD;
  const toSun = new THREE.Vector3(Math.sin(b) * Math.cos(up), Math.sin(up), -Math.cos(b) * Math.cos(up));
  scene.add(sky(stage, toSun, S.farClipM * 0.9));

  scene.add(sand(stage, dunes));
  // Past the dunes the ground lies flat to the haze.
  const far = new THREE.Mesh(new THREE.PlaneGeometry(S.farClipM * 2, S.farClipM * 2), new THREE.MeshStandardMaterial({ color: stage.tint('--sand-far'), roughness: 1, metalness: 0 }));
  far.rotation.x = -Math.PI / 2;
  far.position.y = -0.05;
  scene.add(far);

  // The sun, low in the west: long shadows with soft edges.
  const sun = new THREE.DirectionalLight(stage.tint('--sunlight'), 4);
  const distance = reach * 2;
  sun.position.copy(toSun).multiplyScalar(distance);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = S.shadowSoftness;
  const cam = sun.shadow.camera;
  cam.left = cam.bottom = -reach;
  cam.right = cam.top = reach;
  cam.near = distance * 0.2;
  cam.far = distance * 2;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.8;
  // The cool light of the sky from above, the warm light of the sand from below.
  scene.add(sun, sun.target, new THREE.HemisphereLight(stage.tint('--skylight'), stage.tint('--bounce'), 0.6));
}
