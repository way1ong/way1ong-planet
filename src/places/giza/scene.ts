// The scene of the pyramids of Giza: the three pyramids as the sources give them (src/data/places.json), as they stand
// now, in a desert that is a decoration. Loaded only when the person flies to Giza (rule 7 of CLAUDE.md).
import * as THREE from 'three';
import { PLANET } from '../../config.ts';
import { PLACES } from '../../core/places.ts';
import { solidsOf } from '../../core/scene.ts';
import { groundHeight } from '../../core/terrain.ts';
import { desert } from '../../ui/desert.ts';
import type { PlaceScene } from '../../ui/place-view.ts';
import { pyramidMesh } from '../../ui/pyramid-mesh.ts';
import type { Stage } from '../../ui/stage.ts';

export function buildScene(stage: Stage): PlaceScene {
  const scene = new THREE.Scene();
  const solids = solidsOf(PLACES.giza);
  const dunes = PLANET.places.giza.dunes;
  // The sun's shadows reach a little past the farthest corner of any pyramid.
  const reach = Math.max(...solids.map((s) => Math.hypot(Math.abs(s.x) + s.halfX, Math.abs(s.z) + s.halfZ))) * 1.2;
  desert(stage, scene, dunes, reach);
  const look = { stepM: PLANET.scene.stepM, casingShare: PLANET.scene.casingShare, stone: stage.tint('--stone'), shade: stage.tint('--stone-shade'), casing: stage.tint('--casing') };
  const stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: true });
  for (const s of solids) scene.add(pyramidMesh(s, look, stone));
  return {
    scene,
    solids,
    labels: solids.map((s) => ({ id: s.id, at: [s.x, s.top, s.z] as const })),
    ground: (x, z) => groundHeight(x, z, dunes),
  };
}
