// The drawing surface: one WebGL renderer and one camera for the globe and for every place. The field of view is
// measured across the shorter side of the screen, so a phone held upright sees as much from side to side as a
// computer screen sees from top to bottom.
import * as THREE from 'three';
import { PLANET } from '../config.ts';
import type { Vec3 } from '../core/vec.ts';

export interface Stage {
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  /** Fits the picture to the canvas's size; true when the size has changed. */
  resize(): boolean;
  /** The field of view across the shorter side of the screen, degrees. */
  setFov(deg: number): void;
  /** A point of the scene on the screen, CSS px from the canvas corner; null — behind the camera. */
  onScreen(point: Vec3): { x: number; y: number } | null;
  /** A colour token of the screen (src/styles/tokens.css). */
  tint(name: string): THREE.Color;
  /** Called when the graphics come back after a phone took them away: the frame should be drawn again. */
  onRestore: () => void;
}

/** null — this browser or device cannot draw 3D. */
export function createStage(canvas: HTMLCanvasElement): Stage | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // The sun of a place casts shadows (their edges softened by the light's radius); the globe has no light that does,
  // so it costs it nothing.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const camera = new THREE.PerspectiveCamera(PLANET.fovDeg, 1, 0.001, 100);
  const css = getComputedStyle(canvas);
  let size = { w: 0, h: 0 };
  let across: number = PLANET.fovDeg;
  const fit = () => {
    camera.aspect = size.w / Math.max(1, size.h);
    // The field of view is set across the shorter side; three.js wants it from top to bottom.
    const half = Math.tan((across * Math.PI) / 360);
    camera.fov = size.w < size.h ? (Math.atan(half * (size.h / Math.max(1, size.w))) * 360) / Math.PI : across;
    camera.updateProjectionMatrix();
  };
  const stage: Stage = {
    renderer,
    camera,
    resize() {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === size.w && h === size.h) return false;
      size = { w, h };
      renderer.setSize(w, h, false);
      fit();
      return true;
    },
    setFov(deg) {
      if (deg === across) return;
      across = deg;
      fit();
    },
    onScreen(point) {
      const v = new THREE.Vector3(point[0], point[1], point[2]).project(camera);
      if (v.z > 1 || v.z < -1) return null;
      return { x: ((v.x + 1) / 2) * size.w, y: ((1 - v.y) / 2) * size.h };
    },
    tint(name) {
      return new THREE.Color(css.getPropertyValue(name).trim());
    },
    onRestore: () => undefined,
  };
  // A phone may take the graphics away while the app is in the background and give them back later.
  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => stage.onRestore());
  return stage;
}
