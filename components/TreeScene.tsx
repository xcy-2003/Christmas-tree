import React, { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Environment, OrbitControls, Sparkles } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Foliage } from './Foliage';
import { Ornaments } from './Ornaments';
import { Polaroids } from './Polaroids';
import { Star } from './Star';
import { MotionData } from '../types';

interface TreeSceneProps {
  progress: number;
  motionData: MotionData;
}

export const TreeScene: React.FC<TreeSceneProps> = ({ progress, motionData }) => {
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const groupRef = useRef<THREE.Group>(null);
  
  // Camera animation based on mouse/webcam
  useFrame((state) => {
    if (cameraRef.current) {
        // Base position
        const basePathRadius = 22;
        const time = state.clock.getElapsedTime() * 0.1;
        
        // Auto rotate slowly
        let camX = Math.sin(time) * basePathRadius;
        let camZ = Math.cos(time) * basePathRadius;
        let camY = 4;

        // Add motion influence (parallax)
        // motionData.x is -1 to 1. We shift camera significantly to feel "interactive"
        camX += motionData.x * 5; 
        camY += motionData.y * 3;
        
        // Smooth damp
        cameraRef.current.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.05);
        cameraRef.current.lookAt(0, 2, 0);
    }

    // Interactive rotation of the tree group based on "Gesture" (x movement spins tree)
    if (groupRef.current && Math.abs(motionData.x) > 0.1) {
        groupRef.current.rotation.y += motionData.x * 0.02;
    }
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 4, 22]} fov={50} ref={cameraRef} />
      
      {/* Lighting - Trump Style: Very Bright, Gold Highlights */}
      <ambientLight intensity={0.5} color="#ffffff" />
      <pointLight position={[10, 10, 10]} intensity={1.5} color="#ffd700" />
      <pointLight position={[-10, 15, -5]} intensity={1.5} color="#ffaa00" />
      <spotLight 
        position={[0, 20, 0]} 
        angle={0.5} 
        penumbra={0.5} 
        intensity={2} 
        color="#fff" 
        castShadow 
      />
      
      {/* HDRI Environment */}
      <Environment preset="lobby" blur={0.6} background={false} />

      <group ref={groupRef}>
        <Foliage progress={progress} />
        <Ornaments progress={progress} />
        <Polaroids progress={progress} />
        <Star progress={progress} />
        
        {/* Extra Ambient Sparkles */}
        <Sparkles 
            count={200} 
            scale={12} 
            size={4} 
            speed={0.4} 
            opacity={0.5} 
            color="#ffd700"
        />
      </group>

      {/* Post Processing */}
      <EffectComposer disableNormalPass>
        <Bloom 
            luminanceThreshold={0.8} 
            mipmapBlur 
            intensity={1.5} 
            radius={0.6}
        />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
      </EffectComposer>
    </>
  );
};