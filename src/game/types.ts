export type GamePhase = 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type PowerUpType = 'SHIELD' | 'MAGNET' | 'SLEIGH_DASH';

export type ObstacleKind =
  | 'GIFT_STACK'
  | 'CANDY_ARCH'
  | 'SNOWBALL'
  | 'SNOWMAN'
  | 'FALLING_ICICLE'
  | 'HEARTH_LANTERN';

export interface ScarfNode {
  x: number;
  y: number;
}

export interface PlayerState {
  x: number;
  y: number; // feet y position relative to ground (0 = on ground, negative = above ground)
  vy: number;
  width: number;
  height: number;
  isGrounded: boolean;
  jumpsUsed: number;
  coyoteTimer: number;
  jumpBufferTimer: number;
  isSliding: boolean;
  slideTimer: number;
  fastFalling: boolean;
  runCycle: number;
  lastFootStep: number; // tracks half-cycles for synced snow crunches
  squashX: number;
  squashY: number;
  hitFlash: number;
  shieldActive: boolean;
  magnetTimer: number;
  dashTimer: number; // active invincible comet dash
  dashCharge: number; // 0..100
  scarf: ScarfNode[];
  cape: ScarfNode[];
  blinkTimer: number;
}

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number; // bottom anchor relative to ground (0 = ground level, negative = elevated)
  width: number;
  height: number;
  passed: boolean;
  shattered: boolean;
  rotation: number;
  phase: number;
  variant: number;
  isTopGate?: boolean;
  gateId?: number;
  // For falling icicles
  triggered: boolean;
  vy: number;
  targetY: number;
  initialY: number;
}

export interface Collectible {
  id: number;
  kind: 'BELL' | 'GIFT' | PowerUpType;
  x: number;
  y: number; // center relative to ground (negative = above ground)
  radius: number;
  collected: boolean;
  phase: number;
  magnetized: boolean;
  colorIndex: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  gravity: number;
  drag: number;
  rotation: number;
  vRot: number;
  shape: 'CIRCLE' | 'STAR' | 'SPARK' | 'SNOW' | 'RIBBON' | 'RING' | 'CHUNK';
  additive: boolean;
}

export interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface SnowFlake {
  x: number;
  y: number;
  layer: 0 | 1 | 2; // 0 far, 1 mid, 2 foreground bokeh
  radius: number;
  speedY: number;
  speedX: number;
  driftPhase: number;
  driftAmp: number;
  alpha: number;
  warmth: number; // catches golden light when near lamps
}

export interface BgCabin {
  x: number;
  width: number;
  height: number;
  roofHeight: number;
  windows: Array<{ ox: number; oy: number; lit: boolean; warm: number }>;
  chimneyX: number;
  smokePhase: number;
  hasTree: boolean;
  treeOffset: number;
}

export interface LampPost {
  x: number;
  height: number;
  swayPhase: number;
  hasWreath: boolean;
}

export interface TreeCluster {
  x: number;
  layer: 0 | 1; // 0 mid-far, 1 mid-near
  height: number;
  width: number;
  tiers: number;
  snowCap: number;
  hasLights: boolean;
  lightSeed: number;
}

export interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
}

export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';
export type SnowDensity = 'LIGHT' | 'CLASSIC' | 'BLIZZARD';
export type TouchControlsMode = 'AUTO' | 'ALWAYS' | 'HIDDEN';
export type CameraViewMode = 'STANDARD' | 'WIDE';

export interface DisplaySettings {
  quality: GraphicsQuality;
  snowDensity: SnowDensity;
  volumetricLighting: boolean;
  screenShake: boolean;
  filmGrain: boolean;
  touchControls: TouchControlsMode;
  cameraView: CameraViewMode;
  showFps: boolean;
}

export const DEFAULT_DISPLAY_SETTINGS: DisplaySettings = {
  quality: 'HIGH',
  snowDensity: 'CLASSIC',
  volumetricLighting: true,
  screenShake: true,
  filmGrain: true,
  touchControls: 'AUTO',
  cameraView: 'STANDARD',
  showFps: false,
};

export interface FootprintMark {
  x: number;
  width: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
}

export interface SleighFlyby {
  active: boolean;
  x: number;
  y: number;
  speed: number;
  scale: number;
  wavePhase: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  distance: number;
  bells: number;
  gifts: number;
  combo: number;
  maxCombo: number;
  speedMultiplier: number;
  biomeName: string;
  dashCharge: number; // 0..100
  dashActive: boolean;
  shieldActive: boolean;
  magnetRatio: number; // 0..1
  dashRatio: number; // 0..1
  musicMuted: boolean;
  sfxMuted: boolean;
  trackIndex: number;
  trackName: string;
  fps: number;
  isMobileLayout: boolean;
  settings: DisplaySettings;
}

export interface BiomePalette {
  name: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  vistaTint: string;
  vistaTintAlpha: number;
  auroraA: string;
  auroraB: string;
  auroraC: string;
  moonColor: string;
  moonHalo: string;
  ridgeFar: string;
  ridgeMid: string;
  ridgeNear: string;
  mistColor: string;
  snowTop: string;
  snowBody: string;
  snowDeep: string;
  snowRim: string;
  lampGlow: string;
  cabinWindow: string;
  vignetteColor: string;
}
