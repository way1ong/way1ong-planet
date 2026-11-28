// A pyramid as the scene draws it: four flat faces from the edges of its base to its apex, with no bottom. The solid
// is the one the free flight keeps out of (src/core/scene.ts), so what is seen and what stops the camera agree.
import * as THREE from 'three';
import type { Solid } from '../core/scene.ts';

export function pyramidMesh(s: Solid, material: THREE.Material): THREE.Mesh {
  const { x, z, halfX: a, halfZ: b, height: h } = s;
  // The base's corners counter-clockwise seen from above (x east, z south), then the apex.
  const corners: [number, number, number][] = [
    [x - a, 0, z + b],
    [x + a, 0, z + b],
    [x + a, 0, z - b],
    [x - a, 0, z - b],
  ];
  const apex: [number, number, number] = [x, h, z];
  const positions: number[] = [];
  for (let i = 0; i < 4; i++) {
    const p = corners[i] as [number, number, number];
    const q = corners[(i + 1) % 4] as [number, number, number];
    positions.push(...p, ...q, ...apex);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  // Each face flat: its own normal at its three corners.
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = s.id;
  return mesh;
}
