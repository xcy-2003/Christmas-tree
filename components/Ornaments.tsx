import React, { useLayoutEffect, useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_CONFIG, COLORS } from '../constants';

interface OrnamentsProps {
  progress: number;
}

export const Ornaments: React.FC<OrnamentsProps> = ({ progress }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  
  // Data generation
  const { targets, chaos, rotations, scales, colors } = useMemo(() => {
    const count = TREE_CONFIG.ORNAMENT_COUNT;
    const t = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    const r = new Float32Array(count * 3);
    const s = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);

    const tempColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      // Target (on tree surface)
      const hRatio = Math.random() * 0.9 + 0.1; // Keep off very bottom
      const y = hRatio * TREE_CONFIG.HEIGHT - (TREE_CONFIG.HEIGHT / 2);
      const rad = (1 - hRatio) * TREE_CONFIG.RADIUS_BOTTOM * 0.9; // Slightly inside foliage
      const theta = Math.random() * Math.PI * 2;
      
      t[i * 3] = rad * Math.cos(theta);
      t[i * 3 + 1] = y;
      t[i * 3 + 2] = rad * Math.sin(theta);

      // Chaos
      const cr = TREE_CONFIG.CHAOS_RADIUS * Math.sqrt(Math.random());
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.random() * Math.PI;
      
      c[i * 3] = cr * Math.sin(cPhi) * Math.cos(cTheta);
      c[i * 3 + 1] = cr * Math.sin(cPhi) * Math.sin(cTheta);
      c[i * 3 + 2] = cr * Math.cos(cPhi);

      // Rotation
      r[i * 3] = Math.random() * Math.PI;
      r[i * 3 + 1] = Math.random() * Math.PI;
      r[i * 3 + 2] = Math.random() * Math.PI;

      // Scale
      const scale = Math.random() * 0.4 + 0.2;
      s[i * 3] = scale;
      s[i * 3 + 1] = scale;
      s[i * 3 + 2] = scale;

      // Color
      const type = Math.random();
      if (type > 0.66) tempColor.copy(COLORS.GOLD);
      else if (type > 0.33) tempColor.copy(COLORS.RED_VELVET);
      else tempColor.copy(COLORS.SILVER);
      
      col[i * 3] = tempColor.r;
      col[i * 3 + 1] = tempColor.g;
      col[i * 3 + 2] = tempColor.b;
    }
    return { targets: t, chaos: c, rotations: r, scales: s, colors: col };
  }, []);

  // Update loop
  const tempObj = useMemo(() => new THREE.Object3D(), []);
  const currentProgress = useRef(0);

  useFrame(() => {
    if (!meshRef.current) return;

    // Soft lerp logic for the whole system state
    currentProgress.current = THREE.MathUtils.lerp(currentProgress.current, progress, 0.04);
    const p = currentProgress.current;
    
    // Ease function
    const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

    for (let i = 0; i < TREE_CONFIG.ORNAMENT_COUNT; i++) {
        // Interpolate position
        const cx = chaos[i * 3];
        const cy = chaos[i * 3 + 1];
        const cz = chaos[i * 3 + 2];

        const tx = targets[i * 3];
        const ty = targets[i * 3 + 1];
        const tz = targets[i * 3 + 2];

        tempObj.position.set(
            THREE.MathUtils.lerp(cx, tx, ease),
            THREE.MathUtils.lerp(cy, ty, ease),
            THREE.MathUtils.lerp(cz, tz, ease)
        );

        // Rotate slightly based on time
        tempObj.rotation.set(
            rotations[i * 3] + p * 2, 
            rotations[i * 3 + 1] + p * 2, 
            rotations[i * 3 + 2]
        );

        tempObj.scale.set(
            scales[i * 3],
            scales[i * 3 + 1],
            scales[i * 3 + 2]
        );

        tempObj.updateMatrix();
        meshRef.current.setMatrixAt(i, tempObj.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  useLayoutEffect(() => {
      if(meshRef.current) {
          for(let i=0; i<TREE_CONFIG.ORNAMENT_COUNT; i++) {
              meshRef.current.setColorAt(i, new THREE.Color(colors[i*3], colors[i*3+1], colors[i*3+2]));
          }
          meshRef.current.instanceColor!.needsUpdate = true;
      }
  }, [colors]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, TREE_CONFIG.ORNAMENT_COUNT]}>
      <sphereGeometry args={[1, 32, 32]} />
      <meshStandardMaterial 
        metalness={0.9} 
        roughness={0.1} 
        envMapIntensity={1.5}
      />
    </instancedMesh>
  );
};
