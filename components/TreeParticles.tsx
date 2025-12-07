import React, { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ParticleData } from '../types';

// Colors - Stranger Things Palette
// Neon Red (The Title/Mind Flayer)
const COLOR_NEON_RED = new THREE.Color('#FF0033');
// Lights
const COLOR_PALE_LIGHT = new THREE.Color('#D4E4FF');

// New Geometry Colors (Demogorgon Theme)
// Bright Silver/White (Ash/Bone)
const COLOR_BRIGHT_SILVER = new THREE.Color('#E8F1F5'); 
// Vibrant Fleshy Purple (Demogorgon skin/Inside of the mouth)
const COLOR_VIBRANT_PURPLE = new THREE.Color('#C48FCC'); 

// Constants
const SPHERE_COUNT = 800;
const CUBE_COUNT = 600;
const TREE_HEIGHT = 12;
const MAX_RADIUS = 5;

const tempObject = new THREE.Object3D();
const tempVec = new THREE.Vector3();

// Helper to generate tree shape positions (Spiral/Cone)
const generateTreeData = (count: number, type: 'sphere' | 'cube'): ParticleData[] => {
  const data: ParticleData[] = [];
  for (let i = 0; i < count; i++) {
    // Normalized height (0 bottom to 1 top)
    const yPercent = Math.pow(i / count, 0.8); 
    
    // Invert so 0 is bottom
    const y = (1 - yPercent) * TREE_HEIGHT - (TREE_HEIGHT / 2);
    
    // Radius shrinks as we go up
    const radius = MAX_RADIUS * yPercent * Math.random(); 
    
    // Spiral angle
    const angle = i * 2.39996 + (Math.random() * 0.5);

    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const position = new THREE.Vector3(x, y, z);
    
    // Explosion vector
    const explodeVector = new THREE.Vector3(x, y, z).normalize().multiplyScalar(10 + Math.random() * 10);
    explodeVector.y += Math.random() * 5;

    // Determine Color based on Theme
    let color;
    if (type === 'sphere') {
      // Spheres act as the "Christmas Lights" trying to communicate
      const rand = Math.random();
      if (rand > 0.6) color = COLOR_NEON_RED; // 40% Red
      else if (rand > 0.4) color = COLOR_PALE_LIGHT; // 20% White/Flickering
      else color = COLOR_NEON_RED.clone().multiplyScalar(0.5); // Dim Red
    } else {
      // Cubes (Demogorgon Theme debris/blocks)
      // Using significantly brighter colors for contrast
      color = Math.random() > 0.5 ? COLOR_BRIGHT_SILVER : COLOR_VIBRANT_PURPLE;
    }

    data.push({
      position,
      rotation: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0),
      scale: type === 'sphere' ? 0.15 + Math.random() * 0.2 : 0.2 + Math.random() * 0.4, 
      color,
      explodeVector,
      speed: 0.02 + Math.random() * 0.02
    });
  }
  return data;
};

interface TreeParticlesProps {
  isExploded: boolean;
}

export const TreeParticles: React.FC<TreeParticlesProps> = ({ isExploded }) => {
  const sphereRef = useRef<THREE.InstancedMesh>(null);
  const cubeRef = useRef<THREE.InstancedMesh>(null);
  
  const sphereData = useMemo(() => generateTreeData(SPHERE_COUNT, 'sphere'), []);
  const cubeData = useMemo(() => generateTreeData(CUBE_COUNT, 'cube'), []);
  
  const explosionProgress = useRef(0);

  useEffect(() => {
    if (sphereRef.current) {
      sphereData.forEach((d, i) => sphereRef.current!.setColorAt(i, d.color));
      sphereRef.current.instanceColor!.needsUpdate = true;
    }
    if (cubeRef.current) {
      cubeData.forEach((d, i) => cubeRef.current!.setColorAt(i, d.color));
      cubeRef.current.instanceColor!.needsUpdate = true;
    }
  }, [sphereData, cubeData]);

  useFrame((state, delta) => {
    const target = isExploded ? 1 : 0;
    explosionProgress.current = THREE.MathUtils.lerp(explosionProgress.current, target, delta * 6);

    // Animate Spheres (Lights)
    if (sphereRef.current) {
      sphereData.forEach((data, i) => {
        tempVec.copy(data.position).lerp(data.explodeVector, explosionProgress.current);
        tempObject.position.copy(tempVec);
        
        // Complex Rotation for chaotic feel
        const rotSpeed = explosionProgress.current * delta * 5;
        tempObject.rotation.set(
          data.rotation.x + rotSpeed,
          data.rotation.y + rotSpeed,
          data.rotation.z
        );
        
        // Pulsate scale for spheres to mimic twinkling lights
        const pulse = Math.sin(state.clock.elapsedTime * 2 + i) * 0.1 + 1;
        tempObject.scale.setScalar(data.scale * pulse);
        
        tempObject.updateMatrix();
        sphereRef.current!.setMatrixAt(i, tempObject.matrix);
      });
      sphereRef.current.instanceMatrix.needsUpdate = true;
    }

    // Animate Cubes (Debris/Demogorgon elements)
    if (cubeRef.current) {
      cubeData.forEach((data, i) => {
        tempVec.copy(data.position).lerp(data.explodeVector, explosionProgress.current);
        tempObject.position.copy(tempVec);
        
        const rotSpeed = explosionProgress.current * delta * 5;
        tempObject.rotation.set(
          data.rotation.x + rotSpeed,
          data.rotation.y + rotSpeed,
          data.rotation.z
        );

        tempObject.scale.setScalar(data.scale);
        tempObject.updateMatrix();
        cubeRef.current!.setMatrixAt(i, tempObject.matrix);
      });
      cubeRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Spheres Mesh - High Emissive for Neon Look */}
      <instancedMesh ref={sphereRef} args={[undefined, undefined, SPHERE_COUNT]} castShadow receiveShadow>
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial 
          metalness={0.5} 
          roughness={0.2} 
          emissive={new THREE.Color('#FF0033')} 
          emissiveIntensity={1.5}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Cubes Mesh - Restored to Cubes for original geometric look but with Demogorgon colors */}
      <instancedMesh ref={cubeRef} args={[undefined, undefined, CUBE_COUNT]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 1.5, 1.5]} />
        <meshStandardMaterial 
          color="#ffffff" 
          metalness={0.4} 
          roughness={0.2} 
        />
      </instancedMesh>
    </group>
  );
};
