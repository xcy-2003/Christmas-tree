import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_CONFIG, COLORS } from '../constants';

const vertexShader = `
  uniform float uTime;
  uniform float uProgress; // 0 = Chaos, 1 = Tree
  
  attribute vec3 aChaosPos;
  attribute vec3 aTargetPos;
  attribute float aSize;
  attribute float aSpeed;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  // Simple noise function
  float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
  }

  void main() {
    vColor = aColor;
    
    // Add some wind/floating movement
    float noise = sin(uTime * aSpeed + aChaosPos.x) * 0.2;
    
    // Interpolate position
    // Use a cubic ease for smoother transition
    float t = uProgress;
    float ease = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;

    vec3 currentPos = mix(aChaosPos, aTargetPos, ease);
    
    // Add noise only when chaos or transitioning
    currentPos.y += noise * (1.0 - ease * 0.8);
    
    // Spiral effect during formation
    if (t > 0.0 && t < 1.0) {
        float angle = t * 10.0 * aSpeed;
        float x = currentPos.x * cos(angle) - currentPos.z * sin(angle);
        float z = currentPos.x * sin(angle) + currentPos.z * cos(angle);
        currentPos.x = mix(currentPos.x, x, 0.5 * (1.0 - abs(t - 0.5) * 2.0));
        currentPos.z = mix(currentPos.z, z, 0.5 * (1.0 - abs(t - 0.5) * 2.0));
    }

    vec4 mvPosition = modelViewMatrix * vec4(currentPos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    
    // Size attenuation
    gl_PointSize = aSize * (300.0 / -mvPosition.z);
    
    // Fade out slightly in chaos
    vAlpha = 0.6 + 0.4 * ease;
  }
`;

const fragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Circular particle
    float r = distance(gl_PointCoord, vec2(0.5));
    if (r > 0.5) discard;

    // Soft edge
    float glow = 1.0 - (r * 2.0);
    glow = pow(glow, 1.5);

    gl_FragColor = vec4(vColor, vAlpha * glow);
  }
`;

interface FoliageProps {
  progress: number;
}

export const Foliage: React.FC<FoliageProps> = ({ progress }) => {
  const meshRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const { positions, chaosPositions, colors, sizes, speeds } = useMemo(() => {
    const count = TREE_CONFIG.PARTICLE_COUNT;
    const pos = new Float32Array(count * 3);
    const chaos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const sz = new Float32Array(count);
    const sp = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // 1. Target Position (Spruce Shape)
      // Normalize height 0 to 1
      const hRatio = Math.random(); 
      const y = hRatio * TREE_CONFIG.HEIGHT;
      
      // Spruce Bell Curve: Wider at bottom, sharp taper at top
      const curve = Math.pow(1 - hRatio, 0.8);
      const maxR = curve * TREE_CONFIG.RADIUS_BOTTOM;
      
      const theta = Math.random() * Math.PI * 2;
      
      // Volume Filling Logic:
      // To fill the space around the trunk, we need a mix of distributions.
      // - Standard disk distribution (sqrt(random)) pushes points to the edge (uniform density).
      // - Linear random (random) pushes points towards the center (1/r density).
      
      // Mix: 40% uniform shell, 60% inner filling.
      let rNorm;
      if (Math.random() > 0.6) {
          rNorm = Math.sqrt(Math.random()); // Uniform distribution
      } else {
          rNorm = Math.random(); // Biased towards center, full range
      }

      // Allow particles to go to the very center (no min radius)
      const rVol = maxR * rNorm; 
      
      const tx = rVol * Math.cos(theta);
      const tz = rVol * Math.sin(theta);
      const ty = y - TREE_CONFIG.HEIGHT / 2; // Center Y

      pos[i * 3] = tx;
      pos[i * 3 + 1] = ty;
      pos[i * 3 + 2] = tz;

      // 2. Chaos Position (Sphere)
      const u = Math.random();
      const v = Math.random();
      const phi = Math.acos(2 * v - 1);
      const randomR = TREE_CONFIG.CHAOS_RADIUS * Math.cbrt(Math.random());
      
      const cx = randomR * Math.sin(phi) * Math.cos(2 * Math.PI * u);
      const cy = randomR * Math.sin(phi) * Math.sin(2 * Math.PI * u);
      const cz = randomR * Math.cos(phi);

      chaos[i * 3] = cx;
      chaos[i * 3 + 1] = cy;
      chaos[i * 3 + 2] = cz;

      // 3. Colors
      const isGold = Math.random() > 0.9; // Slightly less gold, more green
      const cObj = isGold ? COLORS.GOLD.clone() : COLORS.EMERALD.clone();
      
      // Depth Coloring:
      // Inner particles (closer to center) should be darker to simulate shadow/volume.
      // rNorm is roughly 0 to 1. 0 is center.
      if (!isGold) {
          const depthDarkness = (1.0 - rNorm) * 0.35; // Increased darkness at center
          cObj.offsetHSL(0, 0, -depthDarkness);
          
          // Add some random variation
          cObj.offsetHSL(0, 0, (Math.random() - 0.5) * 0.1);
      } else {
          cObj.offsetHSL(0, 0, Math.random() * 0.3); // Sparkly gold
      }
      
      cols[i * 3] = cObj.r;
      cols[i * 3 + 1] = cObj.g;
      cols[i * 3 + 2] = cObj.b;

      // 4. Attributes
      sz[i] = Math.random() * 5 + 2;
      sp[i] = Math.random() * 0.5 + 0.5;
    }

    return {
      positions: pos,
      chaosPositions: chaos,
      colors: cols,
      sizes: sz,
      speeds: sp
    };
  }, []);

  useFrame(({ clock }) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = clock.getElapsedTime();
      // Smooth lerp for the progress uniform
      materialRef.current.uniforms.uProgress.value = THREE.MathUtils.lerp(
        materialRef.current.uniforms.uProgress.value,
        progress,
        0.05
      );
    }
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-aTargetPos"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aChaosPos"
          count={chaosPositions.length / 3}
          array={chaosPositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aColor"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aSize"
          count={sizes.length}
          array={sizes}
          itemSize={1}
        />
        <bufferAttribute
          attach="attributes-aSpeed"
          count={speeds.length}
          array={speeds}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        uniforms={{
          uTime: { value: 0 },
          uProgress: { value: 0 },
        }}
      />
    </points>
  );
};