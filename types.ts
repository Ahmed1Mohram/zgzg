export enum AppPhase {
  CALM = 'CALM',
  BREAK = 'BREAK',
  CHAOS = 'CHAOS',
  ENDING = 'ENDING',
  FROZEN = 'FROZEN'
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Shard {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  originX: number;
  originY: number;
  angle: number;
  vAngle: number;
  color: string;
  type: 'tri1' | 'tri2';
  resting: boolean;
  repairIndex: number; // Determines the order of fixing (0 to N)
}