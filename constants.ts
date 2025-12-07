import * as THREE from 'three';

export const COLORS = {
  EMERALD: new THREE.Color('#004b2e'),
  DEEP_GREEN: new THREE.Color('#012b1d'),
  GOLD: new THREE.Color('#ffd700'),
  ROSE_GOLD: new THREE.Color('#b76e79'),
  RED_VELVET: new THREE.Color('#8a0303'),
  SILVER: new THREE.Color('#c0c0c0'),
  WOOD: new THREE.Color('#3b2721'),
};

export const TREE_CONFIG = {
  HEIGHT: 18,
  RADIUS_BOTTOM: 7,
  PARTICLE_COUNT: 9500, // Increased for better volume filling
  ORNAMENT_COUNT: 250,
  POLAROID_COUNT: 40,
  CHAOS_RADIUS: 25,
};