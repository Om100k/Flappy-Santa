import { HolidayAudioEngine } from './audio';
import { BIOME_PALETTES, blendBiomePalettes } from './palettes';
import { renderScene } from './renderer';
import {
  DEFAULT_DISPLAY_SETTINGS,
  type BgCabin,
  type Collectible,
  type DisplaySettings,
  type FloatingCallout,
  type FootprintMark,
  type GamePhase,
  type HudSnapshot,
  type LampPost,
  type Obstacle,
  type Particle,
  type PlayerState,
  type PowerUpType,
  type ScarfNode,
  type ShootingStar,
  type SleighFlyby,
  type SmokePuff,
  type SnowFlake,
  type TreeCluster,
} from './types';

const STORAGE_BEST_KEY = 'sleighlight_best_score_v1';
const STORAGE_SETTINGS_KEY = 'sleighlight_display_settings_v1';
const VISTA_IMAGE_URL = '/src/assets/images/sleighlight_vista_backdrop_1798132953147.jpg';

// Tuned Flappy-Bird-style flight constants
const FLAPPY_GRAVITY = 1260;
const FLAP_VELOCITY = -455;
const DIVE_ACCEL = 1150;
const MAX_FALL_SPEED = 560;
const BASE_SPEED = 310;
const MAX_SPEED = 540;
const SPEED_ACCEL = 5.5;
const DASH_SPEED_BOOST = 230;
const COMBO_WINDOW = 3.2;
const BIOME_DISTANCE = 340;
const PARTICLE_POOL_SIZE = 320;

export class SleighlightEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  public audio: HolidayAudioEngine;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitTimer = 0;
  private fpsFrames = 0;
  private fpsTimer = 0;
  private currentFps = 60;

  private cssWidth = 1280;
  private cssHeight = 720;
  private width = 1280;
  private height = 720;
  private worldScale = 1;
  private groundY = 580;
  private isMobileLayout = false;
  private hasDetectedTouch = false;

  private settings: DisplaySettings;
  private phase: GamePhase = 'TITLE';
  private time = 0;
  private scrollX = 0;
  private speed = BASE_SPEED;
  private distance = 0;
  private score = 0;
  private bestScore = 0;
  private isNewBest = false;
  private bells = 0;
  private gifts = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;

  private hitstopTimer = 0;
  private shakeMag = 0;
  private shakeX = 0;
  private shakeY = 0;
  private flashAlpha = 0;

  private targetParallaxX = 0;
  private targetParallaxY = 0;
  private parallaxX = 0;
  private parallaxY = 0;

  private nextSpawnDist = 280;
  private nextEntityId = 1;
  private nextGateId = 1;
  private passedGateIds = new Set<number>();
  private smokeTimer = 0;
  private powerUpCooldown = 10;
  private shootingStarTimer = 3.5;
  private sleighTimer = 7.5;

  private player: PlayerState;
  private obstacles: Obstacle[] = [];
  private collectibles: Collectible[] = [];
  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];
  private footprints: FootprintMark[] = [];
  private shootingStars: ShootingStar[] = [];
  private sleighFlyby: SleighFlyby = {
    active: false,
    x: -180,
    y: 120,
    speed: 62,
    scale: 0.72,
    wavePhase: 0,
  };
  private snow: SnowFlake[] = [];
  private cabins: BgCabin[] = [];
  private lamps: LampPost[] = [];
  private trees: TreeCluster[] = [];
  private smoke: SmokePuff[] = [];

  private vistaImage: HTMLImageElement | null = null;
  private vistaLoaded = false;

  private diveHeld = false;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D rendering context');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;
    this.audio = new HolidayAudioEngine();

    this.bestScore = this.loadBestScore();
    this.settings = this.loadSettings();
    this.player = this.createInitialPlayer();
    this.initParticlePool();
    this.loadVistaImage();
    this.resize();
    this.seedWorld();
    this.attachEvents();
    this.emitHud();
  }

  private loadBestScore(): number {
    try {
      const raw = localStorage.getItem(STORAGE_BEST_KEY);
      const parsed = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(value: number): void {
    try {
      localStorage.setItem(STORAGE_BEST_KEY, String(Math.floor(value)));
    } catch {
      // Ignore storage errors
    }
  }

  private loadSettings(): DisplaySettings {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (!raw) {
        const isCoarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
        return {
          ...DEFAULT_DISPLAY_SETTINGS,
          quality: isCoarse ? 'HIGH' : 'ULTRA',
        };
      }
      const parsed = JSON.parse(raw) as Partial<DisplaySettings>;
      return { ...DEFAULT_DISPLAY_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_DISPLAY_SETTINGS };
    }
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors
    }
  }

  public updateSettings(partial: Partial<DisplaySettings>): void {
    const prevDensity = this.settings.snowDensity;
    const prevQuality = this.settings.quality;
    const prevCamera = this.settings.cameraView;

    this.settings = { ...this.settings, ...partial };
    this.saveSettings();

    if (prevQuality !== this.settings.quality || prevCamera !== this.settings.cameraView) {
      this.resize();
    }
    if (prevDensity !== this.settings.snowDensity || prevQuality !== this.settings.quality) {
      this.seedSnow();
    }
    this.emitHud();
  }

  public getSettings(): DisplaySettings {
    return this.settings;
  }

  private loadVistaImage(): void {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      this.vistaImage = img;
      this.vistaLoaded = true;
    };
    img.onerror = () => {
      this.vistaLoaded = false;
    };
    img.src = VISTA_IMAGE_URL;
  }

  private createInitialPlayer(): PlayerState {
    const px = this.getPlayerAnchorX();
    const startY = -Math.max(160, Math.round(this.groundY * 0.45));
    const baseY = this.groundY + startY;
    const makeChain = (len: number, ox: number, oy: number): ScarfNode[] =>
      Array.from({ length: len }, (_, i) => ({ x: px + ox - i * 8, y: baseY + oy }));

    return {
      x: px,
      y: startY,
      vy: 0,
      width: 34,
      height: 62,
      isGrounded: false,
      jumpsUsed: 0,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      isSliding: false,
      slideTimer: 0,
      fastFalling: false,
      runCycle: 0,
      lastFootStep: 0,
      squashX: 1,
      squashY: 1,
      hitFlash: 0,
      shieldActive: false,
      magnetTimer: 0,
      dashTimer: 0,
      dashCharge: 35,
      scarf: makeChain(8, -4, -56),
      cape: makeChain(7, -10, -48),
      blinkTimer: 0,
    };
  }

  private getPlayerAnchorX(): number {
    return this.phase === 'TITLE'
      ? Math.max(125, Math.min(this.width * 0.25, 340))
      : Math.max(105, Math.min(this.width * 0.24, 300));
  }

  private initParticlePool(): void {
    this.particles = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      life: 0,
      maxLife: 1,
      color: '#fff',
      alpha: 1,
      gravity: 0,
      drag: 1,
      rotation: 0,
      vRot: 0,
      shape: 'CIRCLE',
      additive: false,
    }));
  }

  private seedSnow(): void {
    const densityMul =
      this.settings.snowDensity === 'LIGHT' ? 0.55 : this.settings.snowDensity === 'BLIZZARD' ? 1.55 : 1;
    const qualityBase =
      this.settings.quality === 'LOW'
        ? 52
        : this.settings.quality === 'MEDIUM'
          ? 85
          : this.settings.quality === 'HIGH'
            ? 122
            : 162;
    const total = Math.round(qualityBase * densityMul);
    const farCutoff = Math.round(total * 0.48);
    const midCutoff = Math.round(total * 0.85);

    this.snow = [];
    for (let i = 0; i < total; i++) {
      const layer: 0 | 1 | 2 = i < farCutoff ? 0 : i < midCutoff ? 1 : 2;
      this.snow.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        layer,
        radius:
          layer === 0
            ? 1.1 + Math.random() * 1.4
            : layer === 1
              ? 2.1 + Math.random() * 2.4
              : 10 + Math.random() * 16,
        speedY:
          (layer === 0 ? 28 + Math.random() * 22 : layer === 1 ? 64 + Math.random() * 40 : 98 + Math.random() * 68) *
          (this.settings.snowDensity === 'BLIZZARD' ? 1.38 : 1),
        speedX:
          (layer === 0 ? -18 : layer === 1 ? -46 : -95) * (this.settings.snowDensity === 'BLIZZARD' ? 1.85 : 1),
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: layer === 0 ? 12 : layer === 1 ? 22 : 34,
        alpha:
          layer === 0
            ? 0.36 + Math.random() * 0.28
            : layer === 1
              ? 0.58 + Math.random() * 0.3
              : 0.14 + Math.random() * 0.18,
        warmth: 0,
      });
    }
  }

  private seedWorld(): void {
    this.seedSnow();

    this.trees = [];
    for (let x = -60; x < this.width + 260; x += 68 + Math.random() * 56) {
      this.trees.push(this.makeTree(x, 0));
    }
    for (let x = -60; x < this.width + 260; x += 130 + Math.random() * 110) {
      this.trees.push(this.makeTree(x, 1));
    }

    this.cabins = [];
    for (let x = 140; x < this.width + 420; x += 380 + Math.random() * 260) {
      this.cabins.push(this.makeCabin(x));
    }

    this.lamps = [];
    for (let x = 80; x < this.width + 460; x += 340) {
      this.lamps.push(this.makeLamp(x));
    }
  }

  private makeTree(x: number, layer: 0 | 1): TreeCluster {
    return {
      x,
      layer,
      height: layer === 0 ? 95 + Math.random() * 75 : 140 + Math.random() * 95,
      width: layer === 0 ? 52 + Math.random() * 28 : 74 + Math.random() * 38,
      tiers: 3 + Math.floor(Math.random() * 2),
      snowCap: Math.random() > 0.12 ? 1 : 0,
      hasLights: layer === 1 && Math.random() > 0.52,
      lightSeed: Math.random() * 100,
    };
  }

  private makeCabin(x: number): BgCabin {
    const width = 94 + Math.random() * 54;
    const height = 54 + Math.random() * 24;
    const cols = width > 120 ? 3 : 2;
    const windows = [];
    for (let i = 0; i < cols; i++) {
      windows.push({
        ox: 14 + i * ((width - 28) / Math.max(1, cols - 1)) - (cols === 2 ? 0 : 9),
        oy: height - 16,
        lit: Math.random() > 0.12,
        warm: 0.7 + Math.random() * 0.3,
      });
    }
    return {
      x,
      width,
      height,
      roofHeight: 34 + Math.random() * 18,
      windows,
      chimneyX: width * (0.2 + Math.random() * 0.55),
      smokePhase: Math.random() * Math.PI * 2,
      hasTree: Math.random() > 0.5,
      treeOffset: -30,
    };
  }

  private makeLamp(x: number): LampPost {
    return {
      x,
      height: 158 + (Math.random() > 0.5 ? 10 : 0),
      swayPhase: Math.random() * Math.PI * 2,
      hasWreath: Math.random() > 0.32,
    };
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.fpsFrames += 1;
      this.fpsTimer += rawDt;
      if (this.fpsTimer >= 0.5) {
        this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
        this.fpsFrames = 0;
        this.fpsTimer = 0;
      }

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.detachEvents();
    this.audio.dispose();
  }

  public startGame(): void {
    this.audio.unlock();
    this.audio.setMoodFilter(true);
    this.phase = 'PLAYING';
    this.distance = 0;
    this.score = 0;
    this.isNewBest = false;
    this.bells = 0;
    this.gifts = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.speed = BASE_SPEED;
    this.obstacles = [];
    this.collectibles = [];
    this.callouts = [];
    this.footprints = [];
    this.passedGateIds.clear();
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.flashAlpha = 0.25;
    this.nextSpawnDist = 420;
    this.powerUpCooldown = 9;
    this.diveHeld = false;
    this.player = this.createInitialPlayer();
    // Give Santa an immediate welcoming upward flap when launching!
    this.flap(true);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      this.audio.setMoodFilter(false);
      this.clearHeldInputs();
      this.emitHud();
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      this.audio.setMoodFilter(true);
      this.lastTimestamp = performance.now();
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.phase = 'TITLE';
    this.audio.setMoodFilter(false);
    this.obstacles = [];
    this.collectibles = [];
    this.callouts = [];
    this.footprints = [];
    this.passedGateIds.clear();
    this.speed = BASE_SPEED * 0.56;
    this.player = this.createInitialPlayer();
    this.clearHeldInputs();
    this.emitHud();
  }

  public triggerDash(): void {
    if (this.phase !== 'PLAYING') return;
    if (this.player.dashTimer > 0) return;
    if (this.player.dashCharge < 100) return;

    this.audio.unlock();
    this.player.dashCharge = 0;
    this.player.dashTimer = 3.2;
    this.player.vy = 0;
    this.flashAlpha = 0.34;
    if (this.settings.screenShake) {
      this.shakeMag = Math.max(this.shakeMag, 9);
    }
    this.audio.playDashStart();
    this.spawnBurst(this.player.x, this.groundY + this.player.y - 34, 22, '#ffd978', 'STAR', true);
    this.spawnRing(this.player.x, this.groundY + this.player.y - 34, 68, '#ffbe55');
    this.addCallout(this.player.x + 20, this.groundY + this.player.y - 84, 'Starlight Dash!', '#ffe082', 1.2);
    this.emitHud();
  }

  public toggleMusicMute(): void {
    this.audio.unlock();
    this.audio.toggleMusicMute();
    this.emitHud();
  }

  public toggleSfxMute(): void {
    this.audio.unlock();
    this.audio.toggleSfxMute();
    this.emitHud();
  }

  public nextTrack(): void {
    this.audio.unlock();
    this.audio.nextTrack();
    this.emitHud();
  }

  public setTrack(index: number): void {
    this.audio.unlock();
    this.audio.setTrack(index);
    this.emitHud();
  }

  private flap(silentOpening = false): void {
    const p = this.player;
    p.vy = FLAP_VELOCITY;
    p.squashX = 0.84;
    p.squashY = 1.2;
    this.diveHeld = false;

    const worldY = this.groundY + p.y - 10;
    this.spawnRing(p.x - 4, worldY, 26, '#ffe694');
    this.spawnBurst(p.x - 8, worldY, 6, '#ffe498', 'STAR', true);
    if (!silentOpening) {
      this.audio.playFlap();
    } else {
      this.audio.playDashStart();
    }
  }

  public triggerJumpInput(): void {
    this.audio.unlock();
    if (this.phase === 'TITLE' || this.phase === 'GAME_OVER') {
      this.startGame();
      return;
    }
    if (this.phase !== 'PLAYING') return;
    this.flap(false);
  }

  public releaseJumpInput(): void {
    // Flappy Bird flaps are fixed crisp impulses — nothing to clip on release!
  }

  public triggerSlideInput(): void {
    this.audio.unlock();
    if (this.phase !== 'PLAYING') return;
    this.diveHeld = true;
    this.player.vy = Math.max(this.player.vy, 280);
  }

  public releaseSlideInput(): void {
    this.diveHeld = false;
  }

  private clearHeldInputs(): void {
    this.diveHeld = false;
  }

  private resize = (): void => {
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };

    const maxDpr =
      this.settings.quality === 'LOW'
        ? 1
        : this.settings.quality === 'MEDIUM'
          ? 1.5
          : this.settings.quality === 'HIGH'
            ? 2
            : 2.5;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    this.cssWidth = Math.max(300, Math.round(rect.width));
    this.cssHeight = Math.max(240, Math.round(rect.height));

    const isCoarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches ||
        window.matchMedia?.('(any-pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0 ||
        'ontouchstart' in window);
    this.isMobileLayout = this.hasDetectedTouch || isCoarse || this.cssWidth < 960;

    const minVirtualW = this.settings.cameraView === 'WIDE' ? 980 : 700;
    this.worldScale =
      this.cssWidth < minVirtualW
        ? this.cssWidth / minVirtualW
        : this.settings.cameraView === 'WIDE'
          ? Math.min(1, this.cssWidth / 1380)
          : 1;

    this.width = Math.round(this.cssWidth / this.worldScale);
    this.height = Math.round(this.cssHeight / this.worldScale);

    const isPortrait = this.cssHeight > this.cssWidth * 1.1;
    this.groundY = Math.round(this.height * (isPortrait ? 0.78 : 0.84));

    this.canvas.width = Math.round(this.cssWidth * dpr);
    this.canvas.height = Math.round(this.cssHeight * dpr);
    this.ctx.setTransform(dpr * this.worldScale, 0, 0, dpr * this.worldScale, 0, 0);

    if (this.player) {
      this.player.x = this.getPlayerAnchorX();
      const ceilingY = -this.groundY + 72;
      if (this.player.y < ceilingY) this.player.y = ceilingY;
    }
  };

  private handleTouchDetect = (): void => {
    this.audio.unlock();
    if (!this.hasDetectedTouch) {
      this.hasDetectedTouch = true;
      if (!this.isMobileLayout) {
        this.isMobileLayout = true;
        this.emitHud();
      }
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.audio.unlock();

    if (e.pointerType === 'touch' && !this.hasDetectedTouch) {
      this.hasDetectedTouch = true;
      if (!this.isMobileLayout) {
        this.isMobileLayout = true;
        this.emitHud();
      }
    }

    if (this.phase === 'TITLE' || this.phase === 'GAME_OVER') {
      this.startGame();
      return;
    }
    if (this.phase !== 'PLAYING') return;

    // Classic instant 0ms Flappy tap anywhere on screen!
    this.flap(false);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'TITLE') return;
    this.targetParallaxX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    this.targetParallaxY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    const code = e.code;

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      e.preventDefault();
      if (this.phase === 'PLAYING') {
        this.triggerJumpInput();
      } else if (this.phase === 'TITLE' || this.phase === 'GAME_OVER') {
        this.startGame();
      } else if (this.phase === 'PAUSED') {
        this.togglePause();
      }
    } else if (code === 'Enter') {
      if (this.phase === 'TITLE' || this.phase === 'GAME_OVER') {
        e.preventDefault();
        this.startGame();
      } else if (this.phase === 'PAUSED') {
        e.preventDefault();
        this.togglePause();
      }
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      e.preventDefault();
      this.triggerSlideInput();
    } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'ArrowRight' || code === 'KeyD') {
      this.triggerDash();
    } else if (code === 'Escape' || code === 'KeyP') {
      e.preventDefault();
      this.togglePause();
    } else if (code === 'KeyM') {
      this.toggleMusicMute();
    } else if (code === 'KeyR' && (this.phase === 'GAME_OVER' || this.phase === 'PAUSED')) {
      this.startGame();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      this.releaseSlideInput();
    }
  };

  private handleBlur = (): void => {
    this.clearHeldInputs();
    if (this.phase === 'PLAYING') {
      this.togglePause();
    }
  };

  private attachEvents(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', this.resize);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('touchstart', this.handleTouchDetect, { passive: true });
  }

  private detachEvents(): void {
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('orientationchange', this.resize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('touchstart', this.handleTouchDetect);
  }

  private update(dt: number): void {
    this.time += dt;

    this.parallaxX += ((this.phase === 'TITLE' ? this.targetParallaxX : 0) - this.parallaxX) * Math.min(1, dt * 3.5);
    this.parallaxY += ((this.phase === 'TITLE' ? this.targetParallaxY : 0) - this.parallaxY) * Math.min(1, dt * 3.5);

    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
    if (this.shakeMag > 0.1 && this.settings.screenShake) {
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeMag;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeMag;
      this.shakeMag *= Math.pow(0.0018, dt);
    } else {
      this.shakeMag = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    if (this.phase === 'PAUSED') {
      this.updateSnow(dt * 0.25, 25);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    const isPlaying = this.phase === 'PLAYING';
    const targetSpeed = isPlaying
      ? Math.min(MAX_SPEED, BASE_SPEED + (this.distance / 10) * (SPEED_ACCEL * 0.32)) +
        (this.player.dashTimer > 0 ? DASH_SPEED_BOOST : 0)
      : this.phase === 'TITLE'
        ? BASE_SPEED * 0.48
        : 0;

    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * (this.phase === 'GAME_OVER' ? 5.2 : 2.8));
    const dx = this.speed * dt;
    this.scrollX += dx;

    if (isPlaying) {
      this.distance += dx / 16.5;
      this.score += (dx / 14) * (this.player.dashTimer > 0 ? 1.8 : 1);

      if (this.combo > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) {
          this.combo = 0;
        }
      }

      const intensity = Math.min(1, (this.speed - BASE_SPEED) / 260 + (this.combo > 3 ? 0.25 : 0));
      this.audio.setIntensity(intensity);
    }

    const anchorX = this.getPlayerAnchorX();
    this.player.x += (anchorX - this.player.x) * Math.min(1, dt * 6);

    this.updateScenery(dt, dx);
    this.updateSnow(dt, this.speed);
    this.updateParticles(dt);
    this.updateCallouts(dt);
    this.updateAtmosphericEvents(dt, dx);
    this.updatePlayer(dt);

    if (isPlaying) {
      this.updateSpawner(dx, dt);
      this.updateObstacles(dt, dx);
      this.updateCollectibles(dt, dx);
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateAtmosphericEvents(dt: number, dx: number): void {
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      const fp = this.footprints[i];
      fp.life += dt;
      fp.x -= dx;
      if (fp.life >= fp.maxLife || fp.x < -40) {
        this.footprints.splice(i, 1);
      }
    }

    this.shootingStarTimer -= dt;
    if (this.shootingStarTimer <= 0) {
      this.shootingStarTimer = 5.5 + Math.random() * 8;
      if (this.settings.quality === 'HIGH' || this.settings.quality === 'ULTRA') {
        const startX = this.width * (0.25 + Math.random() * 0.65);
        const startY = this.height * (0.04 + Math.random() * 0.22);
        this.shootingStars.push({
          x: startX,
          y: startY,
          vx: -290 - Math.random() * 140,
          vy: 110 + Math.random() * 65,
          life: 0,
          maxLife: 0.72 + Math.random() * 0.35,
          length: 95 + Math.random() * 55,
        });
      }
    }
    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const st = this.shootingStars[i];
      st.life += dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      if (st.life >= st.maxLife) {
        this.shootingStars.splice(i, 1);
      }
    }

    if (!this.sleighFlyby.active) {
      this.sleighTimer -= dt;
      if (this.sleighTimer <= 0 && this.settings.quality !== 'LOW') {
        this.sleighFlyby = {
          active: true,
          x: -160,
          y: this.groundY * (0.18 + Math.random() * 0.14),
          speed: 58 + Math.random() * 24,
          scale: 0.56 + Math.random() * 0.24,
          wavePhase: Math.random() * Math.PI * 2,
        };
      }
    } else {
      this.sleighFlyby.x += this.sleighFlyby.speed * dt;
      if (this.sleighFlyby.x > this.width + 220) {
        this.sleighFlyby.active = false;
        this.sleighTimer = 22 + Math.random() * 16;
      }
    }
  }

  private updateScenery(dt: number, dx: number): void {
    for (const t of this.trees) {
      const factor = t.layer === 0 ? 0.24 : 0.45;
      t.x -= dx * factor;
      if (t.x < -120) {
        t.x = this.width + 120 + Math.random() * 140;
        t.height = t.layer === 0 ? 95 + Math.random() * 75 : 140 + Math.random() * 95;
        t.hasLights = t.layer === 1 && Math.random() > 0.52;
      }
    }

    this.smokeTimer += dt;
    for (const c of this.cabins) {
      c.x -= dx * 0.36;
      if (c.x < -c.width - 80) {
        c.x = this.width + 160 + Math.random() * 280;
        c.width = 94 + Math.random() * 54;
      }
    }
    if (this.smokeTimer > 0.28) {
      this.smokeTimer = 0;
      for (const c of this.cabins) {
        if (c.x > -40 && c.x < this.width + 40) {
          this.smoke.push({
            x: c.x + c.chimneyX,
            y: this.groundY - c.height - c.roofHeight * 0.9,
            vx: -18 - Math.random() * 16,
            vy: -24 - Math.random() * 16,
            radius: 7 + Math.random() * 5,
            life: 0,
            maxLife: 2.2 + Math.random() * 0.8,
          });
        }
      }
    }
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const p = this.smoke[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.smoke.splice(i, 1);
      } else {
        p.x += p.vx * dt - dx * 0.36;
        p.y += p.vy * dt;
        p.radius += dt * 9.5;
      }
    }

    for (const l of this.lamps) {
      l.x -= dx * 0.78;
      if (l.x < -80) {
        const rightMost = Math.max(...this.lamps.map((lp) => lp.x), this.width);
        l.x = rightMost + 340;
        l.hasWreath = Math.random() > 0.3;
      }
    }
  }

  private updateSnow(dt: number, windSpeed: number): void {
    const windMul = windSpeed / 400;
    for (const f of this.snow) {
      f.y += f.speedY * dt;
      f.x += f.speedX * (0.4 + windMul * 0.65) * dt;

      if (f.y > this.height + f.radius + 10) {
        f.y = -f.radius - 10;
        f.x = Math.random() * (this.width + 160);
      }
      if (f.x < -f.radius - 40) {
        f.x = this.width + f.radius + 20;
      }

      let warm = 0;
      if (this.settings.volumetricLighting) {
        for (const l of this.lamps) {
          const lx = l.x;
          const ly = this.groundY - l.height + 8;
          const ddx = f.x - lx;
          const ddy = f.y - ly;
          const distSq = ddx * ddx + ddy * ddy;
          if (distSq < 28000) {
            warm = Math.max(warm, 1 - distSq / 28000);
          }
        }
      }
      f.warmth = warm;
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;

    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 6);
    if (p.magnetTimer > 0) p.magnetTimer = Math.max(0, p.magnetTimer - dt);

    p.squashX += (1 - p.squashX) * Math.min(1, dt * 13);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 13);

    if (this.phase === 'TITLE') {
      // Serene floating hover across the moonlit sky on Title Screen
      const hoverTarget = -Math.round(this.groundY * 0.38) + Math.sin(this.time * 2.2) * 24;
      p.y += (hoverTarget - p.y) * Math.min(1, dt * 5);
      p.vy = Math.cos(this.time * 2.2) * 55;
      this.updateClothChains(dt);
      return;
    }

    if (this.phase === 'GAME_OVER') {
      // Dramatic tumble to ground on crash
      if (p.y < 0) {
        p.vy = Math.min(MAX_FALL_SPEED + 220, p.vy + FLAPPY_GRAVITY * dt);
        p.y = Math.min(0, p.y + p.vy * dt);
      }
      this.updateClothChains(dt);
      return;
    }

    // Active Starlight Dash straight-line comet flight!
    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.vy *= Math.pow(0.05, dt);
      p.y += p.vy * dt;
      if (Math.random() < 0.78) {
        this.spawnParticle({
          x: p.x - 16 + (Math.random() - 0.5) * 14,
          y: this.groundY + p.y - 26 - Math.random() * 28,
          vx: -160 - Math.random() * 140,
          vy: (Math.random() - 0.5) * 65,
          size: 3 + Math.random() * 4.5,
          maxLife: 0.36 + Math.random() * 0.22,
          color: Math.random() > 0.4 ? '#ffda78' : '#ff8a4a',
          alpha: 0.9,
          gravity: -20,
          drag: 0.95,
          shape: Math.random() > 0.5 ? 'STAR' : 'SPARK',
          additive: true,
        });
      }
    } else {
      // Classic Flappy Bird flight gravity + optional Dive boost
      const accel = FLAPPY_GRAVITY + (this.diveHeld ? DIVE_ACCEL : 0);
      p.vy = Math.min(this.diveHeld ? MAX_FALL_SPEED + 240 : MAX_FALL_SPEED, p.vy + accel * dt);
      p.y += p.vy * dt;
    }

    // Gentle stardust sparkle trail behind flying Santa
    if (Math.random() < 0.35) {
      this.spawnParticle({
        x: p.x - 14,
        y: this.groundY + p.y - 24 + (Math.random() - 0.5) * 12,
        vx: -this.speed * 0.35,
        vy: (Math.random() - 0.5) * 28,
        size: 2.2 + Math.random() * 2.2,
        maxLife: 0.35 + Math.random() * 0.2,
        color: '#ffe599',
        alpha: 0.55,
        gravity: 30,
        drag: 0.96,
        shape: 'STAR',
        additive: true,
      });
    }

    // Soft sky ceiling clamp so player stays framed inside the night sky
    const ceilingY = -this.groundY + 76;
    if (p.y < ceilingY) {
      p.y = ceilingY;
      if (p.vy < 0) p.vy = 0;
    }

    // Snow ground contact!
    if (p.y >= 0) {
      p.y = 0;
      if (p.dashTimer > 0) {
        p.vy = -120;
      } else if (p.shieldActive) {
        p.shieldActive = false;
        p.vy = FLAP_VELOCITY * 1.18;
        p.hitFlash = 1;
        this.hitstopTimer = 0.05;
        if (this.settings.screenShake) this.shakeMag = 9;
        this.flashAlpha = 0.32;
        this.audio.playShieldBreak();
        this.spawnRing(p.x, this.groundY - 28, 68, '#9eeeff');
        this.spawnSnowSpray(p.x, this.groundY, 16);
        this.addCallout(p.x + 12, this.groundY - 82, 'Shield Saved!', '#9eeeff', 1.1);
      } else {
        this.spawnSnowSpray(p.x, this.groundY, 18);
        this.triggerGameOver();
        return;
      }
    }

    this.updateClothChains(dt);
  }

  private updateClothChains(dt: number): void {
    const p = this.player;
    const baseY = this.groundY + p.y;
    const wind = Math.max(200, this.speed * 0.85);

    const solve = (nodes: ScarfNode[], anchorX: number, anchorY: number, segLen: number, flutterFreq: number) => {
      nodes[0].x = anchorX;
      nodes[0].y = anchorY;
      for (let i = 1; i < nodes.length; i++) {
        const prev = nodes[i - 1];
        const curr = nodes[i];
        curr.x -= wind * dt * 0.32;
        curr.y += Math.sin(this.time * flutterFreq + i * 0.95) * (32 + i * 11) * dt;
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        curr.x = prev.x + (dx / dist) * segLen;
        curr.y = prev.y + (dy / dist) * segLen;
      }
    };

    solve(p.scarf, p.x - 6, baseY - 56, 9.5, 13.5);
    solve(p.cape, p.x - 10, baseY - 46, 9.0, 10.2);
  }

  private updateSpawner(dx: number, dt: number): void {
    this.nextSpawnDist -= dx;
    this.powerUpCooldown -= dt;

    if (this.nextSpawnDist > 0) return;

    const progress = Math.min(1, this.distance / 950);
    const spawnX = this.width + 130;
    const gateWidth = 76;

    // Responsive fair gap size scaled to screen height & gently tightening with distance
    const maxGap = Math.max(190, Math.min(255, this.groundY * 0.44));
    const minGap = Math.max(158, Math.min(190, this.groundY * 0.32));
    const gapSize = maxGap - (maxGap - minGap) * progress;

    // Pick balanced random vertical gap center safely away from ground & sky ceiling
    const ceilingMargin = -this.groundY + gapSize * 0.5 + 68;
    const groundMargin = -gapSize * 0.5 - 68;
    const gapCenterY = ceilingMargin + Math.random() * Math.max(40, groundMargin - ceilingMargin);

    const topGateBottomY = gapCenterY - gapSize * 0.5; // negative offset above ground
    const bottomGateHeight = Math.max(38, -(gapCenterY + gapSize * 0.5));
    const topGateHeight = Math.max(40, this.groundY + topGateBottomY + 50);

    const gateId = this.nextGateId++;
    const styleVariant = Math.floor(Math.random() * 3);

    // Top Hanging Candy-Cane / Holiday Pillar
    this.obstacles.push({
      id: this.nextEntityId++,
      kind: 'CANDY_ARCH',
      x: spawnX,
      y: topGateBottomY,
      width: gateWidth,
      height: topGateHeight,
      passed: false,
      shattered: false,
      rotation: 0,
      phase: Math.random() * 6,
      variant: styleVariant,
      isTopGate: true,
      gateId,
      triggered: false,
      vy: 0,
      targetY: 0,
      initialY: topGateBottomY,
    });

    // Bottom Wrapped Gift Tower Pillar
    this.obstacles.push({
      id: this.nextEntityId++,
      kind: 'GIFT_STACK',
      x: spawnX,
      y: 0,
      width: gateWidth,
      height: bottomGateHeight,
      passed: false,
      shattered: false,
      rotation: 0,
      phase: Math.random() * 6,
      variant: styleVariant,
      isTopGate: false,
      gateId,
      triggered: false,
      vy: 0,
      targetY: 0,
      initialY: 0,
    });

    // Center collectible inside every gate gap!
    const roll = Math.random();
    if (this.powerUpCooldown <= 0 && roll < 0.24) {
      const types: PowerUpType[] = ['SHIELD', 'MAGNET', 'SLEIGH_DASH'];
      const chosen = types[Math.floor(Math.random() * types.length)];
      this.collectibles.push({
        id: this.nextEntityId++,
        kind: chosen,
        x: spawnX + gateWidth * 0.5,
        y: gapCenterY,
        radius: 17,
        collected: false,
        phase: Math.random() * 6,
        magnetized: false,
        colorIndex: 0,
      });
      this.powerUpCooldown = 14 + Math.random() * 8;
    } else {
      const isGift = roll > 0.72;
      this.collectibles.push({
        id: this.nextEntityId++,
        kind: isGift ? 'GIFT' : 'BELL',
        x: spawnX + gateWidth * 0.5,
        y: gapCenterY,
        radius: isGift ? 14 : 12,
        collected: false,
        phase: Math.random() * 6,
        magnetized: false,
        colorIndex: styleVariant,
      });
    }

    // Bonus leading bell midway between gates guiding the smooth Flappy rhythm!
    this.collectibles.push({
      id: this.nextEntityId++,
      kind: 'BELL',
      x: spawnX + gateWidth + 165,
      y: gapCenterY + (Math.random() - 0.5) * 48,
      radius: 11.5,
      collected: false,
      phase: Math.random() * 6,
      magnetized: false,
      colorIndex: 0,
    });

    const spacing = 365 - progress * 55 + Math.random() * 55;
    this.nextSpawnDist = Math.max(310, spacing);
  }

  private updateObstacles(_dt: number, dx: number): void {
    const p = this.player;
    // Forgiving Flappy hurtbox inset so narrow misses feel exhilarating & fair
    const pLeft = p.x - 16;
    const pRight = p.x + 16;
    const pBottom = p.y - 6;
    const pTop = p.y - 54;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.x -= dx;

      if (o.x + o.width < -140 || o.shattered) {
        if (o.x + o.width < -140) this.obstacles.splice(i, 1);
        continue;
      }

      // Clean gate pass bonus (count once per top+bottom gate pair)
      if (!o.passed && o.x + o.width < p.x - 18) {
        o.passed = true;
        if (o.gateId !== undefined && !this.passedGateIds.has(o.gateId)) {
          this.passedGateIds.add(o.gateId);
          this.score += 45;
          p.dashCharge = Math.min(100, p.dashCharge + 5);
        }
      }

      const padX = 7;
      const padY = 5;
      const oLeft = o.x + padX;
      const oRight = o.x + o.width - padX;
      const oBottom = o.y - padY;
      const oTop = o.y - o.height + padY;

      const overlaps = pRight > oLeft && pLeft < oRight && pBottom > oTop && pTop < oBottom;
      if (!overlaps) continue;

      if (p.dashTimer > 0) {
        o.shattered = true;
        this.hitstopTimer = 0.04;
        if (this.settings.screenShake) this.shakeMag = Math.max(this.shakeMag, 8);
        this.score += 120;
        this.audio.playSmash();
        this.spawnBurst(
          o.x + o.width * 0.5,
          this.groundY + (o.isTopGate ? o.y - 40 : o.y - o.height + 40),
          18,
          '#ffd26c',
          'CHUNK',
          false
        );
        this.addCallout(o.x + o.width * 0.5, this.groundY + p.y - 42, '+120', '#ffe082', 1.1);
      } else if (p.shieldActive) {
        p.shieldActive = false;
        o.shattered = true;
        p.hitFlash = 1;
        this.hitstopTimer = 0.055;
        if (this.settings.screenShake) this.shakeMag = Math.max(this.shakeMag, 10);
        this.flashAlpha = 0.34;
        this.audio.playShieldBreak();
        this.spawnRing(p.x, this.groundY + p.y - 34, 72, '#9eeeff');
        this.spawnBurst(p.x, this.groundY + p.y - 34, 22, '#bdf2ff', 'STAR', true);
        this.addCallout(p.x + 12, this.groundY + p.y - 78, 'Shield Saved!', '#9eeeff', 1.1);
      } else {
        this.triggerGameOver();
        return;
      }
    }
  }

  private updateCollectibles(dt: number, dx: number): void {
    const p = this.player;
    const pCenterX = p.x;
    const pCenterY = p.y - 34;
    const magnetRange = p.magnetTimer > 0 ? 310 : 0;

    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      if (c.collected) {
        this.collectibles.splice(i, 1);
        continue;
      }

      c.x -= dx;
      if (c.x < -80) {
        this.collectibles.splice(i, 1);
        continue;
      }

      const ddx = pCenterX - c.x;
      const ddy = pCenterY - c.y;
      const dist = Math.hypot(ddx, ddy);

      if (magnetRange > 0 && c.kind !== 'SHIELD' && c.kind !== 'MAGNET' && c.kind !== 'SLEIGH_DASH' && dist < magnetRange) {
        c.magnetized = true;
        const pull = 780 * dt;
        c.x += (ddx / Math.max(1, dist)) * pull;
        c.y += (ddy / Math.max(1, dist)) * pull;
      } else {
        c.magnetized = false;
      }

      if (dist < c.radius + 34) {
        c.collected = true;
        const worldY = this.groundY + c.y;

        if (c.kind === 'BELL') {
          this.bells += 1;
          this.combo = Math.min(8, this.combo + 1);
          this.maxCombo = Math.max(this.maxCombo, this.combo);
          this.comboTimer = COMBO_WINDOW;
          const pts = 25 * Math.max(1, Math.floor(this.combo / 2) + (this.combo >= 2 ? 0 : 1));
          const reward = Math.round(pts);
          this.score += reward;
          p.dashCharge = Math.min(100, p.dashCharge + 8);
          this.audio.playBellPickup(this.combo - 1);
          this.spawnBurst(c.x, worldY, 7, '#ffdf82', 'STAR', true);
          if (this.combo >= 3) {
            this.addCallout(c.x, worldY - 18, `+${reward}  ×${this.combo}`, '#ffe082', 0.92);
          }
        } else if (c.kind === 'GIFT') {
          this.gifts += 1;
          this.score += 180;
          p.dashCharge = Math.min(100, p.dashCharge + 20);
          this.audio.playGiftPickup();
          this.spawnBurst(c.x, worldY, 16, '#ffd26c', 'RIBBON', false);
          this.spawnRing(c.x, worldY, 36, '#ffe696');
          this.addCallout(c.x, worldY - 22, '+180', '#fff0b2', 1.15);
        } else if (c.kind === 'SHIELD') {
          p.shieldActive = true;
          this.audio.playPowerUp();
          this.spawnRing(c.x, worldY, 44, '#9eeeff');
          this.addCallout(c.x, worldY - 24, 'Starlight Shield', '#9eeeff', 1.12);
        } else if (c.kind === 'MAGNET') {
          p.magnetTimer = 8.5;
          this.audio.playPowerUp();
          this.spawnRing(c.x, worldY, 44, '#ff9cb4');
          this.addCallout(c.x, worldY - 24, 'Bell Magnet', '#ffb3c6', 1.12);
        } else if (c.kind === 'SLEIGH_DASH') {
          p.dashTimer = 3.6;
          p.vy = 0;
          this.flashAlpha = 0.28;
          if (this.settings.screenShake) this.shakeMag = Math.max(this.shakeMag, 8);
          this.audio.playDashStart();
          this.spawnBurst(c.x, worldY, 24, '#ffdc78', 'STAR', true);
          this.addCallout(c.x, worldY - 24, 'Sleigh Dash!', '#ffe082', 1.24);
        }
      }
    }
  }

  private triggerGameOver(): void {
    this.phase = 'GAME_OVER';
    this.player.hitFlash = 1;
    this.hitstopTimer = 0.075;
    if (this.settings.screenShake) this.shakeMag = 14;
    this.flashAlpha = 0.45;
    this.clearHeldInputs();
    this.audio.playGameOver();
    this.audio.setMoodFilter(false);
    this.spawnBurst(this.player.x, this.groundY + this.player.y - 34, 28, '#eef7ff', 'SNOW', false);

    const finalScore = Math.floor(this.score);
    if (finalScore > this.bestScore) {
      this.bestScore = finalScore;
      this.isNewBest = true;
      this.saveBestScore(finalScore);
    }

    this.emitHud();
  }

  private spawnParticle(cfg: Partial<Particle> & { x: number; y: number; color: string }): void {
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (!pt.active) {
        pt.active = true;
        pt.x = cfg.x;
        pt.y = cfg.y;
        pt.vx = cfg.vx ?? 0;
        pt.vy = cfg.vy ?? 0;
        pt.size = cfg.size ?? 4;
        pt.life = 0;
        pt.maxLife = cfg.maxLife ?? 0.5;
        pt.color = cfg.color;
        pt.alpha = cfg.alpha ?? 1;
        pt.gravity = cfg.gravity ?? 0;
        pt.drag = cfg.drag ?? 0.98;
        pt.rotation = cfg.rotation ?? Math.random() * Math.PI * 2;
        pt.vRot = cfg.vRot ?? (Math.random() - 0.5) * 6;
        pt.shape = cfg.shape ?? 'CIRCLE';
        pt.additive = cfg.additive ?? false;
        return;
      }
    }
  }

  private spawnSnowSpray(x: number, y: number, count: number): void {
    const scale = this.settings.quality === 'LOW' ? 0.5 : 1;
    const n = Math.max(1, Math.round(count * scale));
    for (let i = 0; i < n; i++) {
      this.spawnParticle({
        x: x + (Math.random() - 0.5) * 16,
        y,
        vx: -80 - Math.random() * 140 + (Math.random() - 0.3) * 90,
        vy: -80 - Math.random() * 160,
        size: 2.2 + Math.random() * 3.2,
        maxLife: 0.32 + Math.random() * 0.25,
        color: '#f2f8ff',
        alpha: 0.85,
        gravity: 540,
        drag: 0.97,
        shape: 'SNOW',
        additive: false,
      });
    }
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    shape: Particle['shape'],
    additive: boolean
  ): void {
    const scale = this.settings.quality === 'LOW' ? 0.5 : 1;
    const n = Math.max(2, Math.round(count * scale));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 90 + Math.random() * 250;
      this.spawnParticle({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        size: 3.5 + Math.random() * 4.5,
        maxLife: 0.38 + Math.random() * 0.36,
        color,
        alpha: 0.95,
        gravity: shape === 'STAR' ? 120 : 580,
        drag: 0.94,
        shape,
        additive,
      });
    }
  }

  private spawnRing(x: number, y: number, size: number, color: string): void {
    this.spawnParticle({
      x,
      y,
      size,
      maxLife: 0.42,
      color,
      alpha: 0.9,
      shape: 'RING',
      additive: true,
    });
  }

  private addCallout(x: number, y: number, text: string, color: string, scale = 1): void {
    this.callouts.push({
      x,
      y,
      vy: -54,
      text,
      color,
      life: 0,
      maxLife: 0.85,
      scale,
    });
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.active = false;
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.vx *= Math.pow(pt.drag, dt * 60);
      pt.vy *= Math.pow(pt.drag, dt * 60);
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rotation += pt.vRot * dt;
    }
  }

  private updateCallouts(dt: number): void {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      if (c.life >= c.maxLife) {
        this.callouts.splice(i, 1);
      } else {
        c.y += c.vy * dt;
        c.vy *= 0.94;
      }
    }
  }

  private getActivePalette() {
    const cyclePos = (this.distance / BIOME_DISTANCE) % BIOME_PALETTES.length;
    const idxA = Math.floor(cyclePos);
    const idxB = (idxA + 1) % BIOME_PALETTES.length;
    const frac = cyclePos - idxA;
    const blend = frac > 0.7 ? (frac - 0.7) / 0.3 : 0;
    return blendBiomePalettes(BIOME_PALETTES[idxA], BIOME_PALETTES[idxB], blend);
  }

  private render(): void {
    renderScene(this.ctx, {
      width: this.width,
      height: this.height,
      groundY: this.groundY,
      time: this.time,
      scrollX: this.scrollX,
      speed: this.speed,
      shakeX: this.shakeX,
      shakeY: this.shakeY,
      flashAlpha: this.flashAlpha,
      parallaxX: this.parallaxX,
      parallaxY: this.parallaxY,
      palette: this.getActivePalette(),
      settings: this.settings,
      player: this.player,
      obstacles: this.obstacles,
      collectibles: this.collectibles,
      particles: this.particles,
      callouts: this.callouts,
      footprints: this.footprints,
      shootingStars: this.shootingStars,
      sleighFlyby: this.sleighFlyby,
      snow: this.snow,
      cabins: this.cabins,
      lamps: this.lamps,
      trees: this.trees,
      smoke: this.smoke,
      vistaImage: this.vistaImage,
      vistaLoaded: this.vistaLoaded,
      isTitle: this.phase === 'TITLE',
    });
  }

  private emitHud(): void {
    const palette = this.getActivePalette();
    this.onHudUpdate({
      phase: this.phase,
      score: Math.floor(this.score),
      bestScore: Math.max(this.bestScore, Math.floor(this.score)),
      isNewBest: this.isNewBest,
      distance: Math.floor(this.distance),
      bells: this.bells,
      gifts: this.gifts,
      combo: this.combo,
      maxCombo: this.maxCombo,
      speedMultiplier: +(this.speed / BASE_SPEED).toFixed(1),
      biomeName: palette.name,
      dashCharge: Math.round(this.player.dashCharge),
      dashActive: this.player.dashTimer > 0,
      shieldActive: this.player.shieldActive,
      magnetRatio: Math.max(0, Math.min(1, this.player.magnetTimer / 8.5)),
      dashRatio: Math.max(0, Math.min(1, this.player.dashTimer / 3.6)),
      musicMuted: this.audio.isMusicMuted(),
      sfxMuted: this.audio.isSfxMuted(),
      trackIndex: this.audio.getTrackIndex(),
      trackName: this.audio.getTrackName(),
      fps: this.currentFps,
      isMobileLayout: this.isMobileLayout,
      settings: this.settings,
    });
  }
}
