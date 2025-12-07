import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_CONFIG, COLORS } from '../constants';

interface StarProps {
  progress: number;
}

export const Star: React.FC<StarProps> = ({ progress }) => {
  const groupRef = useRef<THREE.Group>(null);

  // Positions
  const { target, chaos } = useMemo(() => {
    // Top of tree
    const t = new THREE.Vector3(0, TREE_CONFIG.HEIGHT / 2 + 0.5, 0); 
    
    // Chaos location
    const c = new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10 + 10,
        (Math.random() - 0.5) * 10
    );
    return { target: t, chaos: c };
  }, []);

  const currentProgress = useRef(0);

  useFrame((state) => {
    if (!groupRef.current) return;

    currentProgress.current = THREE.MathUtils.lerp(currentProgress.current, progress, 0.05);
    const p = currentProgress.current;
    
    const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

    groupRef.current.position.lerpVectors(chaos, target, ease);
    
    // Spin effect
    const time = state.clock.getElapsedTime();
    groupRef.current.rotation.y = time * 0.5 + (1 - p) * 5; // Fast spin in chaos
    groupRef.current.rotation.z = Math.sin(time) * 0.1 * p;
    
    // Scale up when formed
    const s = 0.5 + 0.5 * ease;
    groupRef.current.scale.set(s, s, s);
  });

  return (
    <group ref={groupRef}>
      {/* Glow */}
      <pointLight color={COLORS.GOLD} intensity={3} distance={10} decay={2} />
      
      {/* Geometry */}
      <mesh>
        <octahedronGeometry args={[1.2, 0]} />
        <meshStandardMaterial 
            color={COLORS.GOLD} 
            emissive={COLORS.GOLD}
            emissiveIntensity={1}
            metalness={0.8}
            roughness={0.2}
        />
      </mesh>
      
      {/* Rays */}
      <mesh rotation={[0, 0, Math.PI / 4]}>
         <octahedronGeometry args={[1.2, 0]} />
         <meshStandardMaterial 
            color="#fff" 
            emissive={COLORS.GOLD}
            emissiveIntensity={0.5}
            metalness={1}
            roughness={0}
            wireframe
         />
      </mesh>
    </group>
  );
};
