// What surrounds a monument in the desert, all of it a decoration (said so in the card): the sky from its top down to
// a pale horizon, a haze that hides the far end of the ground, flat sand with a fine grain so a move over it can be
// seen, the sun and the light of the sky.
import * as THREE from 'three';
import { PLANET } from '../config.ts';
import type { Stage } from './stage.ts';

const RAD = Math.PI / 180;

/** Numbers that look random but are the same every time: the grain of the sand never changes between visits. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** A small square of sand with a grain, repeated over the ground. */
function sandTexture(base: THREE.Color): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d') as CanvasRenderingContext2D;
  g.fillStyle = `#${base.getHexString()}`;
  g.fillRect(0, 0, size, size);
  const random = seeded(28112026);
  for (let i = 0; i < 2600; i++) {
    const light = random() < 0.5;
    g.fillStyle = light ? 'rgba(255,255,255,0.10)' : 'rgba(60,35,10,0.10)';
    const r = 1 + random() * 3;
    g.beginPath();
    g.arc(random() * size, random() * size, r, 0, Math.PI * 2);
    g.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The sky as a ball seen from inside: its colour runs from the top down to the horizon. */
function skyDome(top: THREE.Color, horizon: THREE.Color, radius: number): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(radius, 48, 24);
  const position = geometry.getAttribute('position');
  const colours: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const up = Math.max(0, position.getY(i) / radius);
    c.copy(horizon).lerp(top, Math.min(1, up ** 0.6));
    colours.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const dome = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false }));
  dome.renderOrder = -1;
  return dome;
}

/** A desert around the middle of a place, with the sun and the light of the sky; `reach` — how far the sun's shadows go, metres. */
export function desert(stage: Stage, scene: THREE.Scene, reach: number): void {
  const S = PLANET.scene;
  const horizon = stage.tint('--sky-horizon');
  scene.background = horizon;
  scene.fog = new THREE.Fog(stage.tint('--sand-far'), S.farM * 0.6, S.farClipM * 0.5);
  scene.add(skyDome(stage.tint('--sky-top'), horizon, S.farClipM * 0.9));

  const sand = sandTexture(stage.tint('--sand'));
  const size = S.farClipM * 2;
  // One square of grain for every 40 metres of ground (C).
  sand.repeat.set(size / 40, size / 40);
  sand.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshLambertMaterial({ map: sand }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // The sun: its bearing from north and its height over the horizon (src/config.ts); the light of the sky from above
  // and of the sand from below.
  const sun = new THREE.DirectionalLight(stage.tint('--sunlight'), 2.4);
  const b = S.sun.bearingDeg * RAD;
  const up = S.sun.heightDeg * RAD;
  const far = reach * 2;
  sun.position.set(Math.sin(b) * Math.cos(up) * far, Math.sin(up) * far, -Math.cos(b) * Math.cos(up) * far);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const cam = sun.shadow.camera;
  cam.left = cam.bottom = -reach;
  cam.right = cam.top = reach;
  cam.near = far * 0.2;
  cam.far = far * 2;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 1;
  scene.add(sun, sun.target, new THREE.HemisphereLight(stage.tint('--skylight'), stage.tint('--sand'), 1.1));
}
