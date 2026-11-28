// The globe: the map of the Earth laid on a ball of radius one, a thin glow of air round it (a decoration) and a
// mark on every place one can fly to. Lit from where the camera stands, so the side one looks at is always in light:
// the globe shows where places are, not the day and the night.
import * as THREE from 'three';
import { PLANET } from '../config.ts';
import { toGlobe } from '../core/geo.ts';
import type { GlobeView } from '../core/globe.ts';
import { globeEye } from '../core/globe.ts';
import { PLACES, PLACE_IDS, middleOf, type PlaceId } from '../core/places.ts';
import type { Stage } from './stage.ts';
import { EARTH_MAP } from './textures.ts';

export interface GlobeScene {
  scene: THREE.Scene;
  /** Places the camera for this view of the globe. */
  look(view: GlobeView): void;
  /** Where each place's mark is, on the globe of radius one. */
  marks: Record<PlaceId, readonly [number, number, number]>;
  /** Called when the map has arrived: the frame should be drawn again. */
  onLoad: () => void;
}

export function createGlobe(stage: Stage): GlobeScene {
  const scene = new THREE.Scene();
  scene.background = stage.tint('--bg');
  const globe: GlobeScene = { scene, look, marks: {} as GlobeScene['marks'], onLoad: () => undefined };

  const map = new THREE.TextureLoader().load(EARTH_MAP, () => globe.onLoad());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 64), new THREE.MeshLambertMaterial({ map }));
  scene.add(earth);

  // The air: a slightly larger ball seen from inside, faint, brighter at its rim.
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(1.025, 96, 48),
    new THREE.MeshBasicMaterial({ color: stage.tint('--air'), transparent: true, opacity: 0.14, side: THREE.BackSide, depthWrite: false }),
  );
  scene.add(air);

  // Light from the camera, and some light from all around so the edge of the globe is not black.
  const headlight = new THREE.DirectionalLight(0xffffff, 1.7);
  scene.add(headlight, headlight.target, new THREE.AmbientLight(0xffffff, 1.1));

  // The marks keep about the same size on the screen however near the camera comes: they shrink with its height.
  const marks = new THREE.Group();
  scene.add(marks);
  const markMaterial = new THREE.MeshBasicMaterial({ color: stage.tint('--marker') });
  const edgeMaterial = new THREE.MeshBasicMaterial({ color: stage.tint('--marker-edge') });
  for (const id of PLACE_IDS) {
    const { lat, lon } = middleOf(PLACES[id]);
    const at = toGlobe(lat, lon);
    globe.marks[id] = at;
    // A dark ring and a bright dot, lying on the ground.
    const edge = new THREE.Mesh(new THREE.CircleGeometry(0.014, 32), edgeMaterial);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.01, 32), markMaterial);
    for (const [disc, lift] of [[edge, 1.0015], [dot, 1.002]] as const) {
      disc.position.set(at[0] * lift, at[1] * lift, at[2] * lift);
      disc.lookAt(at[0] * 2, at[1] * 2, at[2] * 2);
      marks.add(disc);
    }
  }

  function look(view: GlobeView): void {
    stage.setFov(PLANET.fovDeg);
    const eye = globeEye(view);
    stage.camera.position.set(eye[0], eye[1], eye[2]);
    stage.camera.up.set(0, 1, 0);
    stage.camera.lookAt(0, 0, 0);
    stage.camera.near = Math.max(0.0005, (view.distance - 1) * 0.3);
    stage.camera.far = view.distance + 2;
    stage.camera.updateProjectionMatrix();
    headlight.position.set(eye[0], eye[1], eye[2]);
    const size = Math.min(1, (view.distance - 1) / (PLANET.globe.start.distance - 1));
    for (const disc of marks.children) disc.scale.setScalar(size);
  }

  return globe;
}
