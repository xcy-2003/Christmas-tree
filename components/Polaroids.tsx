import React, { useRef, useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { TREE_CONFIG } from '../constants';

interface PolaroidsProps {
  progress: number;
}

// A single polaroid geometry reuse
const FrameGeometry = () => {
    // 0.8 width, 1.0 height
    const shape = useMemo(() => {
        const s = new THREE.Shape();
        const w = 0.8;
        const h = 1.0;
        const m = 0.05; // margin
        s.moveTo(-w/2, -h/2);
        s.lineTo(w/2, -h/2);
        s.lineTo(w/2, h/2);
        s.lineTo(-w/2, h/2);
        s.lineTo(-w/2, -h/2);
        return s;
    }, []);
    return <extrudeGeometry args={[shape, { depth: 0.02, bevelEnabled: false }]} />;
}

// We need a specific component to load texture to avoid rules violation hook issues
const PolaroidMesh: React.FC<{ index: number, globalProgress: number, chaosPos: THREE.Vector3, targetPos: THREE.Vector3 }> = ({ index, globalProgress, chaosPos, targetPos }) => {
    const meshRef = useRef<THREE.Group>(null);
    const seed = index * 123;
    // Load random image
    const texture = useTexture(`https://picsum.photos/seed/${seed}/200/200`);
    
    // Add random spin
    const rotationAxis = useMemo(() => new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize(), []);
    const rotationSpeed = Math.random() * 0.5;

    useFrame((state, delta) => {
        if (!meshRef.current) return;
        
        // Custom independent lerp speed for "floating" effect
        const t = globalProgress;
        const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        meshRef.current.position.lerpVectors(chaosPos, targetPos, ease);
        
        // Always face roughly towards center but tumble in chaos
        if (t > 0.9) {
            meshRef.current.lookAt(0, meshRef.current.position.y, 0);
            meshRef.current.rotateY(Math.PI); // Flip to face out
        } else {
             meshRef.current.rotateOnAxis(rotationAxis, rotationSpeed * delta * (1.1 - t));
        }
    });

    return (
        <group ref={meshRef}>
            {/* White Frame */}
            <mesh>
                <boxGeometry args={[1, 1.2, 0.05]} />
                <meshStandardMaterial color="#fff" roughness={0.6} />
            </mesh>
            {/* Photo */}
            <mesh position={[0, 0.1, 0.03]}>
                <planeGeometry args={[0.85, 0.85]} />
                <meshBasicMaterial map={texture} />
            </mesh>
        </group>
    )
}

export const Polaroids: React.FC<PolaroidsProps> = ({ progress }) => {
    // Generate data once
    const items = useMemo(() => {
        const arr = [];
        for(let i=0; i<TREE_CONFIG.POLAROID_COUNT; i++) {
            // Target
            const hRatio = Math.random() * 0.8 + 0.1;
            const y = hRatio * TREE_CONFIG.HEIGHT - (TREE_CONFIG.HEIGHT / 2);
            const r = (1 - hRatio) * TREE_CONFIG.RADIUS_BOTTOM + 0.5; // Sit on tips
            const theta = Math.random() * Math.PI * 2;
            const target = new THREE.Vector3(r * Math.cos(theta), y, r * Math.sin(theta));

            // Chaos
            const cr = TREE_CONFIG.CHAOS_RADIUS * 0.8;
            const cx = (Math.random() - 0.5) * 2 * cr;
            const cy = (Math.random() - 0.5) * 2 * cr;
            const cz = (Math.random() - 0.5) * 2 * cr;
            const chaos = new THREE.Vector3(cx, cy, cz);

            arr.push({ id: i, chaos, target });
        }
        return arr;
    }, []);

    return (
        <group>
            {items.map((item) => (
                <PolaroidMesh 
                    key={item.id} 
                    index={item.id} 
                    globalProgress={progress} 
                    chaosPos={item.chaos} 
                    targetPos={item.target} 
                />
            ))}
        </group>
    );
};
