// A place: its scene is a script of its own (src/places/<id>/scene.ts), fetched when the person flies there, so the
// app stays light however many places it has (rule 7 of CLAUDE.md). The camera looks from a point of free flight.
import * as THREE from 'three';
import { PLANET } from '../config.ts';
import type { PlaceId } from '../core/places.ts';
import { lookDirection, type FreeView, type Ground, type Solid } from '../core/scene.ts';
import type { Stage } from './stage.ts';

export interface PlaceScene {
  scene: THREE.Scene;
  /** The monuments as the free flight keeps out of them. */
  solids: Solid[];
  /** Where each monument's name is written: over its top. */
  labels: { id: string; at: readonly [number, number, number] }[];
  /** The height of the ground: the free flight keeps over it. */
  ground: Ground;
}

type SceneModule = { buildScene(stage: Stage): PlaceScene };

const SCENES: Record<PlaceId, () => Promise<SceneModule>> = {
  giza: () => import('../places/giza/scene.ts'),
};

/** The scene of a place; a failure (no connection on the first visit) is the caller's to tell. */
export async function loadPlace(id: PlaceId, stage: Stage): Promise<PlaceScene> {
  const module = await SCENES[id]();
  return module.buildScene(stage);
}

export function lookFrom(stage: Stage, view: FreeView): void {
  const camera = stage.camera;
  stage.setFov(PLANET.scene.fovDeg);
  // The colours of the light of a place are fitted to the screen as a film would take them; the globe keeps its map's.
  stage.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  stage.renderer.toneMappingExposure = PLANET.scene.exposure;
  const d = lookDirection(view);
  camera.position.set(view.at[0], view.at[1], view.at[2]);
  camera.up.set(0, 1, 0);
  camera.lookAt(view.at[0] + d[0], view.at[1] + d[1], view.at[2] + d[2]);
  if (camera.near !== PLANET.scene.nearM || camera.far !== PLANET.scene.farClipM) {
    camera.near = PLANET.scene.nearM;
    camera.far = PLANET.scene.farClipM;
    camera.updateProjectionMatrix();
  }
}
