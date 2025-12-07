import * as THREE from 'three';

export interface ParticleData {
  position: THREE.Vector3;
  rotation: THREE.Euler;
  scale: number;
  color: THREE.Color;
  explodeVector: THREE.Vector3;
  speed: number;
}
