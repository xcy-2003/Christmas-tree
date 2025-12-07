import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_CONFIG, COLORS } from '../constants';

interface TrunkProps {
  progress: number;
}

export const Trunk: React.FC<TrunkProps> = ({ progress }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 60; // Segments

  const { targets, chaos, rotations, scales } = useMemo(() => {
    const t = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    const r = new Float32Array(count * 3);
    const s = new Float32Array(count * 3);

    const segmentHeight = TREE_CONFIG.HEIGHT / count;

    for (let i = 0; i < count; i++) {
      // TARGET: Stacked vertically
      const y = (i * segmentHeight) - (TREE_CONFIG.HEIGHT / 2) + (segmentHeight / 2);
      
      t[i * 3] = 0;
      t[i * 3 + 1] = y;
      t[i * 3 + 2] = 0;

      // CHAOS: Random Scatter
      const cr = TREE_CONFIG.CHAOS_RADIUS * 0.5 * Math.random();
      const cTheta = Math.random() * Math.PI * 2;
      const cPhi = Math.random() * Math.PI;

      c[i * 3] = cr * Math.sin(cPhi) * Math.cos(cTheta);
      c[i * 3 + 1] = cr * Math.sin(cPhi) * Math.sin(cTheta);
      c[i * 3 + 2] = cr * Math.cos(cPhi);

      // ROTATION
      r[i * 3] = (Math.random() - 0.5) * 0.5; // Slight jitter in tree form
      r[i * 3 + 1] = Math.random() * Math.PI * 2;
      r[i * 3 + 2] = (Math.random() - 0.5) * 0.5;

      // SCALE: Taper towards top
      const taper = 1 - (i / count);
      const width = 0.8 * taper + 0.2; // Base width to tip width
      s[i * 3] = width;
      s[i * 3 + 1] = 1; // Y Scale (height of segment)
      s[i * 3 + 2] = width;
    }

    return { targets: t, chaos: c, rotations: r, scales: s };
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const currentProgress = useRef(0);

  useFrame(() => {
    if (!meshRef.current) return;
    
    currentProgress.current = THREE.MathUtils.lerp(currentProgress.current, progress, 0.05);
    const p = currentProgress.current;
    
    // Cubic ease
    const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;

    for (let i = 0; i < count; i++) {
        const cx = chaos[i * 3];
        const cy = chaos[i * 3 + 1];
        const cz = chaos[i * 3 + 2];

        const tx = targets[i * 3];
        const ty = targets[i * 3 + 1];
        const tz = targets[i * 3 + 2];

        dummy.position.set(
            THREE.MathUtils.lerp(cx, tx, ease),
            THREE.MathUtils.lerp(cy, ty, ease),
            THREE.MathUtils.lerp(cz, tz, ease)
        );

        // In chaos, rotate wildly. In tree, stabilize.
        const rx = rotations[i * 3];
        const ry = rotations[i * 3 + 1];
        const rz = rotations[i * 3 + 2];

        dummy.rotation.set(
            rx + (1 - ease) * i * 0.1, 
            ry + (1 - ease) * i * 0.1, 
            rz + (1 - ease) * i * 0.1
        );

        dummy.scale.set(
            scales[i * 3],
            scales[i * 3 + 1] * (TREE_CONFIG.HEIGHT / count), // Adjust cylinder height
            scales[i * 3 + 2]
        );

        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <cylinderGeometry args={[1, 1, 1, 8]} />
      <meshStandardMaterial color={COLORS.WOOD} roughness={0.9} />
    </instancedMesh>
  );
};
