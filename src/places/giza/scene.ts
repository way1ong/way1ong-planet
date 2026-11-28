// The scene of the pyramids of Giza: the three pyramids as the sources give them (src/data/places.json), standing in
// a desert that is a decoration. Loaded only when the person flies to Giza (rule 7 of CLAUDE.md).
import * as THREE from 'three';
import { PLACES } from '../../core/places.ts';
import { solidsOf } from '../../core/scene.ts';
import { desert } from '../../ui/desert.ts';
import type { PlaceScene } from '../../ui/place-view.ts';
import { pyramidMesh } from '../../ui/pyramid-mesh.ts';
import type { Stage } from '../../ui/stage.ts';

export function buildScene(stage: Stage): PlaceScene {
  const scene = new THREE.Scene();
  const solids = solidsOf(PLACES.giza);
  // The sun's shadows reach a little past the farthest corner of any pyramid.
  const reach = Math.max(...solids.map((s) => Math.hypot(Math.abs(s.x) + s.halfX, Math.abs(s.z) + s.halfZ))) * 1.2;
  desert(stage, scene, reach);
  const stone = new THREE.MeshLambertMaterial({ color: stage.tint('--stone') });
  for (const s of solids) scene.add(pyramidMesh(s, stone));
  return { scene, solids, labels: solids.map((s) => ({ id: s.id, at: [s.x, s.height, s.z] as const })) };
}
