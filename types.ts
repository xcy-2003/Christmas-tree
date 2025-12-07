export enum TreeState {
  CHAOS = 'CHAOS',
  FORMING = 'FORMING',
  FORMED = 'FORMED'
}

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface MotionData {
  x: number; // -1 to 1
  y: number; // -1 to 1
  intensity: number; // 0 to 1
}
