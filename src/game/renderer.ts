import type {
  BgCabin,
  BiomePalette,
  Collectible,
  DisplaySettings,
  FloatingCallout,
  FootprintMark,
  LampPost,
  Obstacle,
  Particle,
  PlayerState,
  ShootingStar,
  SleighFlyby,
  SmokePuff,
  SnowFlake,
  TreeCluster,
} from './types';

export interface RenderContextState {
  width: number;
  height: number;
  groundY: number;
  time: number;
  scrollX: number;
  speed: number;
  shakeX: number;
  shakeY: number;
  flashAlpha: number;
  parallaxX: number;
  parallaxY: number;
  palette: BiomePalette;
  settings: DisplaySettings;
  player: PlayerState;
  obstacles: Obstacle[];
  collectibles: Collectible[];
  particles: Particle[];
  callouts: FloatingCallout[];
  footprints: FootprintMark[];
  shootingStars: ShootingStar[];
  sleighFlyby: SleighFlyby;
  snow: SnowFlake[];
  cabins: BgCabin[];
  lamps: LampPost[];
  trees: TreeCluster[];
  smoke: SmokePuff[];
  vistaImage: HTMLImageElement | null;
  vistaLoaded: boolean;
  isTitle: boolean;
}

interface StarDot {
  x: number;
  y: number;
  r: number;
  twinkleSpeed: number;
  phase: number;
  warm: boolean;
}

const STARS: StarDot[] = Array.from({ length: 110 }, (_, i) => {
  const s1 = Math.sin(i * 127.1 + 31.7) * 43758.5453;
  const s2 = Math.sin(i * 269.5 + 17.3) * 43758.5453;
  const s3 = Math.sin(i * 419.2 + 53.1) * 43758.5453;
  return {
    x: s1 - Math.floor(s1),
    y: (s2 - Math.floor(s2)) * 0.56,
    r: 0.7 + (s3 - Math.floor(s3)) * 2.1,
    twinkleSpeed: 1.4 + (i % 7) * 0.45,
    phase: i * 1.37,
    warm: i % 5 === 0,
  };
});

// Cached lightweight offscreen film-grain pattern for cinematic texture
let grainPattern: CanvasPattern | null = null;
function getGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (grainPattern) return grainPattern;
  const off = document.createElement('canvas');
  off.width = 128;
  off.height = 128;
  const octx = off.getContext('2d');
  if (!octx) return null;
  const img = octx.createImageData(128, 128);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.random() * 255;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 14;
  }
  octx.putImageData(img, 0, 0);
  grainPattern = ctx.createPattern(off, 'repeat');
  return grainPattern;
}

export function renderScene(ctx: CanvasRenderingContext2D, s: RenderContextState): void {
  const { width: W, height: H, groundY, time, palette, settings } = s;
  const q = settings.quality;
  const useVolumetrics = settings.volumetricLighting && q !== 'LOW';
  const highDetail = q === 'HIGH' || q === 'ULTRA';
  const ultraDetail = q === 'ULTRA';

  ctx.save();
  ctx.translate(s.shakeX, s.shakeY);

  // 1. Sky base gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY + 24);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(0.56, palette.skyMid);
  skyGrad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-30, -30, W + 60, H + 60);

  // 2. Painterly generated vista backdrop with subtle drift, pointer parallax & biome tint
  if (s.vistaLoaded && s.vistaImage) {
    drawVistaBackdrop(ctx, s);
  } else {
    drawProceduralMoonAndStars(ctx, s);
  }

  // Twinkling stars & occasional shooting stars
  drawTwinklingStars(ctx, W, H, time, highDetail ? 110 : 55);
  if (highDetail && s.shootingStars.length > 0) {
    drawShootingStars(ctx, s.shootingStars);
  }

  // 3. Flowing volumetric Aurora Borealis curtains with shimmer rays
  if (useVolumetrics) {
    drawAurora(ctx, W, groundY, time, palette, highDetail, ultraDetail);
  }

  // 4. Distant Santa sleigh & reindeer flyby silhouette across the sky
  if (s.sleighFlyby.active && q !== 'LOW') {
    drawSleighFlyby(ctx, s.sleighFlyby, time);
  }

  // 5. Diagonal volumetric moonbeams (crepuscular rays)
  if (useVolumetrics) {
    drawMoonbeams(ctx, W, groundY, time, palette, ultraDetail ? 6 : 4);
  }

  // 6. Layered distant alpine ridges bathed in atmospheric mist
  const pShiftX = s.parallaxX * 14;
  drawMountainRidge(ctx, W, groundY, s.scrollX * 0.06 - pShiftX * 0.4, 130, 0.0021, 1.4, palette.ridgeFar, 0.56);
  drawAtmosphericMistBand(ctx, W, groundY - 125, 135, palette.mistColor);

  // 7. Mid-far snow-laden pine silhouettes
  drawTreesLayer(ctx, s.trees, 0, groundY - 14, palette, time, highDetail);
  drawMountainRidge(ctx, W, groundY, s.scrollX * 0.14 - pShiftX * 0.7, 72, 0.0036, 2.7, palette.ridgeMid, 0.74);

  // 8. Distant festive timber cabins & drifting chimney smoke
  drawCabins(ctx, s.cabins, s.smoke, groundY, palette, time, useVolumetrics);

  // 9. Mid-near pines with delicate twinkling fairy lights
  drawTreesLayer(ctx, s.trees, 1, groundY - 4, palette, time, highDetail);
  drawAtmosphericMistBand(ctx, W, groundY - 68, 86, palette.mistColor);

  // 10. Far snowfall behind village lamps
  drawSnowLayer(ctx, s.snow, 0, time, false);

  // 11. Frosted alpine split-rail fence for foreground speed parallax
  if (q !== 'LOW') {
    drawSnowFence(ctx, W, groundY, s.scrollX * 0.62, palette);
  }

  // 12. Foreground festive lamp posts + warm arcing fairy-light garlands
  drawLampGarlandsAndPosts(ctx, s.lamps, groundY, palette, time, useVolumetrics);

  // 13. Snow ground crust, footprints & subsurface volumetric shading
  drawGround(ctx, W, H, groundY, s.scrollX, palette);
  drawFootprints(ctx, s.footprints, groundY);

  // 14. Dynamic lantern light spill cast onto the snow directly beneath Santa
  if (useVolumetrics) {
    drawPlayerLanternSpill(ctx, s.player, groundY, time, ultraDetail);
  }

  // 15. Volumetric additive light pools cast by lamp posts onto snow & air
  if (useVolumetrics) {
    drawLampVolumetricCones(ctx, s.lamps, groundY, palette, time, ultraDetail);
  }

  // 16. Mid snowfall (6-point crystalline flakes on High/Ultra)
  drawSnowLayer(ctx, s.snow, 1, time, highDetail);

  // 17. Collectibles (Jingle Bells, Magic Gifts, Power-Ups)
  drawCollectibles(ctx, s.collectibles, groundY, time, s.player, useVolumetrics);

  // 18. Obstacles (with crisp silhouettes, snow caps, warm rim-lighting & telegraphs)
  drawObstacles(ctx, s.obstacles, groundY, time, palette, s.player, highDetail);

  // 19. Ground contact shadow under player
  drawPlayerShadow(ctx, s.player, groundY);

  // 20. Hero Santa Runner with Verlet scarf/cape physics & volumetric lantern glow
  drawPlayer(ctx, s.player, groundY, time, s.speed, s.isTitle, useVolumetrics);

  // 21. Pooled particle bursts & glowing ribbons
  drawParticles(ctx, s.particles);

  // 22. Speed lines during Dash or high velocity
  drawSpeedLines(ctx, W, groundY, s.speed, s.player.dashTimer > 0, time);

  // 23. Foreground out-of-focus bokeh snow catching warm lamp light
  drawSnowLayer(ctx, s.snow, 2, time, false);

  // 24. Floating world callouts (+50, x4, etc.)
  drawCallouts(ctx, s.callouts);

  // 25. Title-screen subtle negative-space scrim on left for razor-sharp crest legibility
  if (s.isTitle) {
    const scrim = ctx.createLinearGradient(0, 0, W * 0.68, 0);
    scrim.addColorStop(0, 'rgba(4, 10, 20, 0.56)');
    scrim.addColorStop(0.55, 'rgba(4, 10, 20, 0.25)');
    scrim.addColorStop(1, 'rgba(4, 10, 20, 0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W * 0.72, H);
  }

  // 26. Subtle cinema frost-edge vignette & warm-impact flash
  const vig = ctx.createRadialGradient(
    W * 0.5,
    H * 0.48,
    Math.min(W, H) * 0.34,
    W * 0.5,
    H * 0.5,
    Math.max(W, H) * 0.8
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, palette.vignetteColor);
  ctx.fillStyle = vig;
  ctx.fillRect(-30, -30, W + 60, H + 60);

  // Soft icy speed frost on screen edges when sprinting fast or dashing
  const frostIntensity = s.player.dashTimer > 0 ? 0.14 : Math.max(0, (s.speed - 610) / 2200);
  if (frostIntensity > 0.01 && useVolumetrics) {
    const frostGrad = ctx.createRadialGradient(
      W * 0.5,
      H * 0.5,
      Math.min(W, H) * 0.42,
      W * 0.5,
      H * 0.5,
      Math.max(W, H) * 0.72
    );
    frostGrad.addColorStop(0, 'rgba(200, 232, 255, 0)');
    frostGrad.addColorStop(1, s.player.dashTimer > 0 ? `rgba(255, 208, 128, ${frostIntensity})` : `rgba(186, 226, 255, ${frostIntensity})`);
    ctx.fillStyle = frostGrad;
    ctx.fillRect(-30, -30, W + 60, H + 60);
  }

  // Optional theatrical subtle film grain
  if (settings.filmGrain && q !== 'LOW') {
    const pat = getGrainPattern(ctx);
    if (pat) {
      ctx.save();
      ctx.globalAlpha = ultraDetail ? 0.42 : 0.28;
      ctx.fillStyle = pat;
      ctx.fillRect(-10, -10, W + 20, H + 20);
      ctx.restore();
    }
  }

  if (s.flashAlpha > 0.005) {
    ctx.fillStyle = `rgba(255, 240, 208, ${s.flashAlpha})`;
    ctx.fillRect(-30, -30, W + 60, H + 60);
  }

  ctx.restore();
}

function drawVistaBackdrop(ctx: CanvasRenderingContext2D, s: RenderContextState): void {
  const img = s.vistaImage!;
  const W = s.width;
  const H = s.height;
  const targetH = s.groundY + 75;
  const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const drawW = Math.max(W * 1.14, targetH * imgAspect);
  const drawH = drawW / imgAspect;
  const panSpan = Math.max(0, drawW - W);
  const autoPan = panSpan > 0 ? (Math.sin(s.time * 0.045) * 0.5 + 0.5) * panSpan : 0;
  const panX = -Math.max(0, Math.min(panSpan, autoPan + s.parallaxX * 22));
  const panY = targetH - drawH + s.parallaxY * 8;

  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.drawImage(img, panX, Math.min(0, panY * 0.35), drawW, drawH);

  if (s.palette.vistaTintAlpha > 0.01) {
    ctx.fillStyle = s.palette.vistaTint;
    ctx.globalAlpha = s.palette.vistaTintAlpha;
    ctx.fillRect(0, 0, W, targetH + 40);
  }
  ctx.restore();
}

function drawProceduralMoonAndStars(ctx: CanvasRenderingContext2D, s: RenderContextState): void {
  const mx = s.width * 0.82;
  const my = s.height * 0.21;
  ctx.save();
  const halo = ctx.createRadialGradient(mx, my, 18, mx, my, 240);
  halo.addColorStop(0, s.palette.moonColor);
  halo.addColorStop(0.2, s.palette.moonHalo);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(mx, my, 240, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = s.palette.moonColor;
  ctx.beginPath();
  ctx.arc(mx, my, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTwinklingStars(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  time: number,
  count: number
): void {
  ctx.save();
  const lim = Math.min(count, STARS.length);
  for (let i = 0; i < lim; i++) {
    const star = STARS[i];
    const twinkle = 0.42 + 0.58 * Math.sin(time * star.twinkleSpeed + star.phase);
    const sx = star.x * W;
    const sy = star.y * H;
    ctx.globalAlpha = twinkle * 0.82;
    ctx.fillStyle = star.warm ? '#ffe8bd' : '#e6f0ff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r * (0.85 + twinkle * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawShootingStars(ctx: CanvasRenderingContext2D, stars: ShootingStar[]): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';
  for (const st of stars) {
    const t = st.life / st.maxLife;
    const alpha = Math.sin(t * Math.PI) * 0.88;
    const norm = Math.hypot(st.vx, st.vy) || 1;
    const tx = st.x - (st.vx / norm) * st.length;
    const ty = st.y - (st.vy / norm) * st.length;
    const grad = ctx.createLinearGradient(st.x, st.y, tx, ty);
    grad.addColorStop(0, `rgba(255, 250, 230, ${alpha})`);
    grad.addColorStop(1, 'rgba(200, 228, 255, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(st.x, st.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 252, 240, ${alpha})`;
    ctx.beginPath();
    ctx.arc(st.x, st.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSleighFlyby(ctx: CanvasRenderingContext2D, s: SleighFlyby, time: number): void {
  ctx.save();
  ctx.translate(s.x, s.y + Math.sin(time * 1.8 + s.wavePhase) * 6);
  ctx.scale(s.scale, s.scale);

  // Shimmering stardust wake trailing behind sleigh
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const wake = ctx.createLinearGradient(-150, 6, -24, 6);
  wake.addColorStop(0, 'rgba(255, 228, 150, 0)');
  wake.addColorStop(1, 'rgba(255, 228, 150, 0.42)');
  ctx.strokeStyle = wake;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-150, 10 + Math.sin(time * 4) * 3);
  ctx.quadraticCurveTo(-80, 0, -24, 6);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = 'rgba(12, 22, 36, 0.85)';
  ctx.strokeStyle = 'rgba(255, 234, 186, 0.25)';
  ctx.lineWidth = 0.8;

  // Sleigh silhouette
  ctx.beginPath();
  ctx.moveTo(-26, 2);
  ctx.quadraticCurveTo(-24, 12, -8, 12);
  ctx.lineTo(12, 12);
  ctx.quadraticCurveTo(22, 12, 26, 3);
  ctx.lineTo(16, 3);
  ctx.lineTo(10, -4);
  ctx.lineTo(-10, -4);
  ctx.lineTo(-18, -10);
  ctx.closePath();
  ctx.fill();
  // Runners
  ctx.strokeStyle = 'rgba(18, 30, 46, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, 16);
  ctx.lineTo(22, 16);
  ctx.quadraticCurveTo(30, 16, 32, 10);
  ctx.stroke();
  // Tiny Santa silhouette head
  ctx.beginPath();
  ctx.arc(-4, -9, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Reins line
  ctx.strokeStyle = 'rgba(255, 234, 180, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(94, -4);
  ctx.stroke();

  // 3 galloping reindeer silhouettes
  for (let i = 0; i < 3; i++) {
    const rx = 44 + i * 26;
    const ry = -2 + Math.sin(time * 5 + i * 1.4) * 3;
    ctx.fillStyle = 'rgba(12, 22, 36, 0.85)';
    ctx.beginPath();
    ctx.ellipse(rx, ry, 8, 3.6, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Neck + head
    ctx.beginPath();
    ctx.moveTo(rx + 4, ry - 2);
    ctx.lineTo(rx + 10, ry - 9);
    ctx.lineTo(rx + 14, ry - 8);
    ctx.lineTo(rx + 9, ry + 1);
    ctx.closePath();
    ctx.fill();
    // Tiny Rudolph red nose glow on lead deer!
    if (i === 2) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = '#ff5a52';
      ctx.beginPath();
      ctx.arc(rx + 14.5, ry - 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(rx + 14.5, ry - 8, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawAurora(
  ctx: CanvasRenderingContext2D,
  W: number,
  groundY: number,
  time: number,
  palette: BiomePalette,
  highDetail: boolean,
  ultraDetail: boolean
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  const ribbons = [
    { baseY: groundY * 0.24, amp: 26, height: 122, speed: 0.24, phase: 0, color: palette.auroraA },
    { baseY: groundY * 0.30, amp: 32, height: 96, speed: 0.18, phase: 2.1, color: palette.auroraB },
    { baseY: groundY * 0.19, amp: 18, height: 78, speed: 0.31, phase: 4.3, color: palette.auroraC },
  ];

  const steps = highDetail ? 28 : 18;
  for (const r of ribbons) {
    const grad = ctx.createLinearGradient(0, r.baseY - r.height, 0, r.baseY + 25);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.62, r.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;

    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const px = (i / steps) * (W + 40) - 20;
      const wave =
        Math.sin(i * 0.42 + time * r.speed + r.phase) * r.amp +
        Math.cos(i * 0.23 - time * r.speed * 0.6) * (r.amp * 0.45);
      const py = r.baseY + wave;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = steps; i >= 0; i--) {
      const px = (i / steps) * (W + 40) - 20;
      const wave =
        Math.sin(i * 0.42 + time * r.speed + r.phase) * r.amp +
        Math.cos(i * 0.23 - time * r.speed * 0.6) * (r.amp * 0.45);
      const thickness = r.height * (0.72 + 0.28 * Math.sin(i * 0.55 + time * 0.4));
      ctx.lineTo(px, r.baseY + wave - thickness);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Vertical luminous shimmer curtains for High/Ultra cinematic aurora
  if (highDetail) {
    const rayCount = ultraDetail ? 20 : 12;
    for (let i = 0; i < rayCount; i++) {
      const rx = ((i + 0.5) / rayCount) * W + Math.sin(time * 0.35 + i * 1.9) * 28;
      const baseY = groundY * (0.24 + 0.05 * Math.sin(i * 0.9 + time * 0.22));
      const rh = 65 + (i % 4) * 28;
      const alpha = 0.04 + 0.045 * Math.max(0, Math.sin(time * 1.1 + i * 2.3));
      const rg = ctx.createLinearGradient(rx, baseY - rh, rx, baseY + 12);
      rg.addColorStop(0, 'rgba(0,0,0,0)');
      rg.addColorStop(0.7, palette.auroraA.replace(/[\d.]+\)$/, `${alpha})`));
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx - 6, baseY - rh, 12, rh + 12);
    }
  }

  ctx.restore();
}

function drawMoonbeams(
  ctx: CanvasRenderingContext2D,
  W: number,
  groundY: number,
  time: number,
  palette: BiomePalette,
  count: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const originX = W * 0.82;
  const originY = groundY * 0.19;

  for (let i = 0; i < count; i++) {
    const sway = Math.sin(time * 0.18 + i * 1.6) * 28;
    const spread = 85 + i * 38;
    const endX = originX - 200 - i * 145 + sway;
    const alpha = 0.045 + 0.025 * Math.sin(time * 0.35 + i * 2.1);

    const grad = ctx.createLinearGradient(originX, originY, endX, groundY);
    grad.addColorStop(0, palette.moonHalo.replace(/[\d.]+\)$/, `${alpha * 2.2})`));
    grad.addColorStop(0.65, palette.moonHalo.replace(/[\d.]+\)$/, `${alpha})`));
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(originX - 10, originY);
    ctx.lineTo(originX + 20, originY);
    ctx.lineTo(endX + spread, groundY + 10);
    ctx.lineTo(endX - spread * 0.6, groundY + 10);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawMountainRidge(
  ctx: CanvasRenderingContext2D,
  W: number,
  groundY: number,
  offset: number,
  amp: number,
  freq: number,
  seed: number,
  color: string,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, groundY + 10);
  const step = 28;
  for (let x = -20; x <= W + 40; x += step) {
    const wx = x + offset;
    const h =
      Math.abs(Math.sin(wx * freq + seed)) * amp * 0.65 +
      Math.abs(Math.sin(wx * freq * 2.3 + seed * 2.1)) * amp * 0.35;
    ctx.lineTo(x, groundY - h - 6);
  }
  ctx.lineTo(W + 40, groundY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawAtmosphericMistBand(
  ctx: CanvasRenderingContext2D,
  W: number,
  topY: number,
  height: number,
  color: string
): void {
  const grad = ctx.createLinearGradient(0, topY, 0, topY + height);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.65, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-20, topY, W + 40, height);
}

function drawTreesLayer(
  ctx: CanvasRenderingContext2D,
  trees: TreeCluster[],
  layer: 0 | 1,
  baseY: number,
  palette: BiomePalette,
  time: number,
  highDetail: boolean
): void {
  const bodyColor = layer === 0 ? palette.ridgeMid : palette.ridgeNear;

  for (const t of trees) {
    if (t.layer !== layer) continue;
    const x = t.x;
    const h = t.height;
    const w = t.width;

    ctx.fillStyle = '#141016';
    ctx.fillRect(x - w * 0.08, baseY - h * 0.16, w * 0.16, h * 0.22);

    for (let i = 0; i < t.tiers; i++) {
      const ratio = i / t.tiers;
      const tierY = baseY - h * (0.14 + ratio * 0.62);
      const tierH = h * (0.42 - ratio * 0.12);
      const tierW = w * (1 - ratio * 0.42);

      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(x, tierY - tierH);
      ctx.lineTo(x + tierW * 0.56, tierY);
      ctx.quadraticCurveTo(x, tierY + 5, x - tierW * 0.56, tierY);
      ctx.closePath();
      ctx.fill();

      if (t.snowCap > 0) {
        ctx.fillStyle = layer === 0 ? 'rgba(186, 214, 232, 0.38)' : 'rgba(222, 238, 250, 0.5)';
        ctx.beginPath();
        ctx.moveTo(x, tierY - tierH);
        ctx.lineTo(x + tierW * 0.34, tierY - tierH * 0.32);
        ctx.quadraticCurveTo(x, tierY - tierH * 0.42, x - tierW * 0.34, tierY - tierH * 0.32);
        ctx.closePath();
        ctx.fill();
      }
    }

    if (layer === 1 && t.hasLights && highDetail) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const lightColors = ['#ffd47a', '#ff7b7b', '#8ce8c4', '#ffe9a8'];
      for (let i = 0; i < 6; i++) {
        const ly = baseY - h * (0.24 + i * 0.1);
        const lx = x + Math.sin(i * 2.1 + t.lightSeed) * (w * (0.28 - i * 0.032));
        const pulse = 0.65 + 0.35 * Math.sin(time * 2.4 + i + t.lightSeed);
        ctx.fillStyle = lightColors[i % lightColors.length];
        ctx.globalAlpha = pulse * 0.88;
        ctx.beginPath();
        ctx.arc(lx, ly, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = pulse * 0.28;
        ctx.beginPath();
        ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function drawSnowFence(
  ctx: CanvasRenderingContext2D,
  W: number,
  groundY: number,
  offset: number,
  palette: BiomePalette
): void {
  const postSpacing = 96;
  const start = -(offset % postSpacing) - postSpacing;
  const railY1 = groundY - 22;
  const railY2 = groundY - 12;

  ctx.save();
  ctx.fillStyle = 'rgba(22, 26, 36, 0.72)';
  ctx.fillRect(-10, railY1, W + 20, 3.5);
  ctx.fillRect(-10, railY2, W + 20, 3);

  // Subtle snow rim on upper fence rail
  ctx.fillStyle = palette.snowRim;
  ctx.globalAlpha = 0.38;
  ctx.fillRect(-10, railY1 - 2, W + 20, 2);
  ctx.globalAlpha = 1;

  for (let x = start; x < W + postSpacing; x += postSpacing) {
    ctx.fillStyle = 'rgba(20, 22, 32, 0.82)';
    ctx.fillRect(x - 3, groundY - 30, 6, 32);
    // Tiny snow cap puff on fence post
    ctx.fillStyle = palette.snowRim;
    ctx.globalAlpha = 0.58;
    ctx.beginPath();
    ctx.ellipse(x, groundY - 30, 5.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawCabins(
  ctx: CanvasRenderingContext2D,
  cabins: BgCabin[],
  smoke: SmokePuff[],
  groundY: number,
  palette: BiomePalette,
  time: number,
  useVolumetrics: boolean
): void {
  ctx.save();
  for (const puff of smoke) {
    const t = puff.life / puff.maxLife;
    ctx.globalAlpha = (1 - t) * 0.2;
    ctx.fillStyle = t < 0.28 ? '#ffe2b8' : '#dce9f4';
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  for (const c of cabins) {
    const baseY = groundY - 2;
    const x = c.x;
    const w = c.width;
    const h = c.height;

    ctx.fillStyle = '#1d1620';
    ctx.fillRect(x + c.chimneyX - 6, baseY - h - c.roofHeight * 0.85, 12, c.roofHeight * 0.65);

    ctx.fillStyle = '#1b1a26';
    ctx.fillRect(x, baseY - h, w, h);

    ctx.strokeStyle = 'rgba(255, 224, 180, 0.05)';
    ctx.lineWidth = 1;
    for (let ly = 12; ly < h; ly += 12) {
      ctx.beginPath();
      ctx.moveTo(x, baseY - ly);
      ctx.lineTo(x + w, baseY - ly);
      ctx.stroke();
    }

    ctx.fillStyle = '#131622';
    ctx.beginPath();
    ctx.moveTo(x - 14, baseY - h + 4);
    ctx.lineTo(x + w * 0.5, baseY - h - c.roofHeight);
    ctx.lineTo(x + w + 14, baseY - h + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.snowTop;
    ctx.beginPath();
    ctx.moveTo(x - 16, baseY - h + 3);
    ctx.quadraticCurveTo(x + w * 0.25, baseY - h - c.roofHeight * 0.45, x + w * 0.5, baseY - h - c.roofHeight - 3);
    ctx.quadraticCurveTo(x + w * 0.75, baseY - h - c.roofHeight * 0.45, x + w + 16, baseY - h + 3);
    ctx.lineTo(x + w + 8, baseY - h + 9);
    ctx.quadraticCurveTo(x + w * 0.5, baseY - h - c.roofHeight + 13, x - 8, baseY - h + 9);
    ctx.closePath();
    ctx.fill();

    for (const win of c.windows) {
      if (!win.lit) continue;
      const wx = x + win.ox;
      const wy = baseY - win.oy;
      const flicker = 0.88 + 0.12 * Math.sin(time * 3.1 + wx * 0.09);

      if (useVolumetrics) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const glow = ctx.createRadialGradient(wx + 9, wy + 10, 4, wx + 9, wy + 10, 50);
        glow.addColorStop(0, `rgba(255, 210, 125, ${0.46 * flicker})`);
        glow.addColorStop(0.5, `rgba(255, 168, 72, ${0.15 * flicker})`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(wx + 9, wy + 10, 50, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = palette.cabinWindow;
      ctx.globalAlpha = flicker;
      ctx.fillRect(wx, wy, 18, 22);
      ctx.globalAlpha = 1;

      ctx.strokeStyle = '#332018';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + 9, wy);
      ctx.lineTo(wx + 9, wy + 22);
      ctx.moveTo(wx, wy + 11);
      ctx.lineTo(wx + 18, wy + 11);
      ctx.stroke();

      ctx.fillStyle = palette.snowRim;
      ctx.fillRect(wx - 2, wy + 21, 22, 3.5);
    }

    ctx.strokeStyle = '#2d5c3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, baseY - 24, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#d93838';
    ctx.beginPath();
    ctx.arc(x + w * 0.5, baseY - 19, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLampGarlandsAndPosts(
  ctx: CanvasRenderingContext2D,
  lamps: LampPost[],
  groundY: number,
  palette: BiomePalette,
  time: number,
  useVolumetrics: boolean
): void {
  for (let i = 0; i < lamps.length - 1; i++) {
    const a = lamps[i];
    const b = lamps[i + 1];
    if (b.x - a.x > 650 || b.x < a.x) continue;

    const ax = a.x;
    const ay = groundY - a.height + 16;
    const bx = b.x;
    const by = groundY - b.height + 16;
    const cx = (ax + bx) * 0.5;
    const cy = Math.max(ay, by) + 34;

    ctx.strokeStyle = 'rgba(28, 30, 42, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(cx, cy, bx, by);
    ctx.stroke();

    const bulbCount = 9;
    ctx.save();
    if (useVolumetrics) ctx.globalCompositeOperation = 'screen';
    for (let j = 1; j < bulbCount; j++) {
      const t = j / bulbCount;
      const mt = 1 - t;
      const px = mt * mt * ax + 2 * mt * t * cx + t * t * bx;
      const py = mt * mt * ay + 2 * mt * t * cy + t * t * by;
      const tw = 0.75 + 0.25 * Math.sin(time * 2.8 + j * 1.3 + a.swayPhase);
      const isWarm = j % 3 !== 1;
      const col = isWarm ? '#ffd784' : '#ff8a73';

      if (useVolumetrics) {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.3 * tw;
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = col;
      ctx.globalAlpha = 0.95 * tw;
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const l of lamps) {
    const x = l.x;
    const topY = groundY - l.height;

    ctx.fillStyle = '#18202c';
    ctx.fillRect(x - 3.5, topY + 12, 7, l.height - 12);
    ctx.beginPath();
    ctx.moveTo(x - 10, groundY + 2);
    ctx.lineTo(x + 10, groundY + 2);
    ctx.lineTo(x + 5, groundY - 22);
    ctx.lineTo(x - 5, groundY - 22);
    ctx.closePath();
    ctx.fill();

    ctx.fillRect(x - 14, topY + 18, 28, 3.5);

    if (l.hasWreath) {
      ctx.strokeStyle = '#1f5434';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(x, topY + 40, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#c92c34';
      ctx.beginPath();
      ctx.arc(x, topY + 47, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    const flicker = 0.92 + 0.08 * Math.sin(time * 4.5 + l.swayPhase);
    ctx.fillStyle = palette.lampGlow;
    ctx.globalAlpha = flicker;
    ctx.beginPath();
    ctx.moveTo(x - 9, topY + 1);
    ctx.lineTo(x + 9, topY + 1);
    ctx.lineTo(x + 7, topY + 16);
    ctx.lineTo(x - 7, topY + 16);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#fff9df';
    ctx.beginPath();
    ctx.arc(x, topY + 8, 3.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#141c28';
    ctx.beginPath();
    ctx.moveTo(x - 13, topY + 2);
    ctx.lineTo(x, topY - 12);
    ctx.lineTo(x + 13, topY + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = palette.snowRim;
    ctx.beginPath();
    ctx.moveTo(x - 11, topY - 1);
    ctx.quadraticCurveTo(x, topY - 13, x + 11, topY - 1);
    ctx.lineTo(x + 6, topY - 1);
    ctx.quadraticCurveTo(x, topY - 7, x - 6, topY - 1);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLampVolumetricCones(
  ctx: CanvasRenderingContext2D,
  lamps: LampPost[],
  groundY: number,
  _palette: BiomePalette,
  time: number,
  ultraDetail: boolean
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  for (const l of lamps) {
    const x = l.x;
    const topY = groundY - l.height + 8;
    const flicker = 0.9 + 0.1 * Math.sin(time * 4.2 + l.swayPhase);
    const haloR = ultraDetail ? 155 : 130;

    const halo = ctx.createRadialGradient(x, topY, 6, x, topY, haloR);
    halo.addColorStop(0, `rgba(255, 224, 152, ${(ultraDetail ? 0.5 : 0.42) * flicker})`);
    halo.addColorStop(0.45, `rgba(255, 180, 82, ${0.16 * flicker})`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, topY, haloR, 0, Math.PI * 2);
    ctx.fill();

    const cone = ctx.createLinearGradient(x, topY, x, groundY + 14);
    cone.addColorStop(0, `rgba(255, 212, 128, ${(ultraDetail ? 0.28 : 0.22) * flicker})`);
    cone.addColorStop(0.65, `rgba(255, 184, 92, ${0.09 * flicker})`);
    cone.addColorStop(1, 'rgba(255, 170, 72, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(x - 10, topY + 6);
    ctx.lineTo(x + 10, topY + 6);
    ctx.lineTo(x + 112, groundY + 14);
    ctx.lineTo(x - 112, groundY + 14);
    ctx.closePath();
    ctx.fill();

    const pool = ctx.createRadialGradient(x, groundY + 4, 8, x, groundY + 4, 102);
    pool.addColorStop(0, `rgba(255, 206, 118, ${0.38 * flicker})`);
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pool;
    ctx.save();
    ctx.translate(x, groundY + 6);
    ctx.scale(1.4, 0.28);
    ctx.beginPath();
    ctx.arc(0, 0, 100, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawPlayerLanternSpill(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  groundY: number,
  time: number,
  ultraDetail: boolean
): void {
  const heightAbove = Math.max(0, -p.y);
  const fade = Math.max(0.15, 1 - heightAbove / 230);
  const lx = p.x + 26;
  const flicker = 0.92 + 0.08 * Math.sin(time * 9);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.translate(lx, groundY + 5);
  ctx.scale(1.5, 0.34);
  const r = ultraDetail ? 86 : 68;
  const spill = ctx.createRadialGradient(0, 0, 6, 0, 0, r);
  spill.addColorStop(0, `rgba(255, 208, 114, ${0.42 * fade * flicker})`);
  spill.addColorStop(1, 'rgba(255, 154, 48, 0)');
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  groundY: number,
  scrollX: number,
  palette: BiomePalette
): void {
  const groundGrad = ctx.createLinearGradient(0, groundY - 4, 0, H + 20);
  groundGrad.addColorStop(0, palette.snowTop);
  groundGrad.addColorStop(0.18, palette.snowBody);
  groundGrad.addColorStop(0.65, palette.snowDeep);
  groundGrad.addColorStop(1, '#08121f');

  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.moveTo(-20, groundY);
  for (let x = -20; x <= W + 40; x += 32) {
    const ripple = Math.sin((x + scrollX) * 0.015) * 2.2 + Math.cos((x + scrollX) * 0.038) * 1.1;
    ctx.lineTo(x, groundY + ripple);
  }
  ctx.lineTo(W + 40, H + 40);
  ctx.lineTo(-20, H + 40);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = palette.snowRim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = -20; x <= W + 40; x += 32) {
    const ripple = Math.sin((x + scrollX) * 0.015) * 2.2 + Math.cos((x + scrollX) * 0.038) * 1.1;
    if (x === -20) ctx.moveTo(x, groundY + ripple);
    else ctx.lineTo(x, groundY + ripple);
  }
  ctx.stroke();

  ctx.save();
  ctx.fillStyle = '#ffffff';
  const tile = 90;
  const startOffset = -(scrollX % tile);
  for (let x = startOffset; x < W + tile; x += tile) {
    const worldIdx = Math.floor((x + scrollX) / tile);
    const sparkleY = groundY + 12 + ((worldIdx * 37) % 28);
    const sparkleA = 0.25 + 0.35 * Math.sin(worldIdx * 2.1 + scrollX * 0.012);
    ctx.globalAlpha = sparkleA;
    ctx.beginPath();
    ctx.arc(x + ((worldIdx * 19) % 50), sparkleY, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.14;
    ctx.fillRect(x + 8, groundY + 5, 24, 2.5);
  }
  ctx.restore();
}

function drawFootprints(
  ctx: CanvasRenderingContext2D,
  footprints: FootprintMark[],
  groundY: number
): void {
  if (footprints.length === 0) return;
  ctx.save();
  for (const fp of footprints) {
    const t = fp.life / fp.maxLife;
    ctx.globalAlpha = (1 - t) * fp.alpha;
    ctx.fillStyle = '#47688a';
    ctx.beginPath();
    ctx.ellipse(fp.x, groundY + 3.5, fp.width * 0.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSnowLayer(
  ctx: CanvasRenderingContext2D,
  snow: SnowFlake[],
  layer: 0 | 1 | 2,
  time: number,
  crystalline: boolean
): void {
  ctx.save();
  for (const f of snow) {
    if (f.layer !== layer) continue;
    const sway = Math.sin(time * 1.4 + f.driftPhase) * f.driftAmp;
    const fx = f.x + sway;
    const fy = f.y;

    if (layer === 2) {
      const tint = f.warmth > 0.25 ? '255, 224, 158' : '226, 240, 255';
      const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, f.radius);
      grad.addColorStop(0, `rgba(${tint}, ${f.alpha * 0.72})`);
      grad.addColorStop(0.55, `rgba(${tint}, ${f.alpha * 0.34})`);
      grad.addColorStop(1, `rgba(${tint}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx, fy, f.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (crystalline && f.radius > 2.8) {
      // Crisp 6-point crystalline snowflake silhouette
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(time * 0.7 + f.driftPhase);
      ctx.globalAlpha = f.alpha;
      ctx.strokeStyle = f.warmth > 0.3 ? '#ffe8bb' : '#eef6ff';
      ctx.lineWidth = 1.1;
      for (let a = 0; a < 3; a++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-f.radius * 1.15, 0);
        ctx.lineTo(f.radius * 1.15, 0);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = f.warmth > 0.3 ? '#ffe8bb' : '#eef6ff';
      ctx.beginPath();
      ctx.arc(fx, fy, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCollectibles(
  ctx: CanvasRenderingContext2D,
  collectibles: Collectible[],
  groundY: number,
  time: number,
  player: PlayerState,
  useVolumetrics: boolean
): void {
  for (const c of collectibles) {
    if (c.collected) continue;
    const bob = Math.sin(time * 4.2 + c.phase) * 5.5;
    const cx = c.x;
    const cy = groundY + c.y + bob;

    if (c.magnetized) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 228, 138, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(player.x, groundY + player.y - player.height * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    if (c.kind === 'BELL') {
      drawJingleBell(ctx, cx, cy, c.radius, time + c.phase, useVolumetrics);
    } else if (c.kind === 'GIFT') {
      drawMagicGift(ctx, cx, cy, c.radius, c.colorIndex, time + c.phase, useVolumetrics);
    } else {
      drawPowerUpOrb(ctx, cx, cy, c.radius, c.kind, time + c.phase, useVolumetrics);
    }
  }
}

function drawJingleBell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  t: number,
  useVolumetrics: boolean
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 3.5) * 0.14);

  if (useVolumetrics) {
    ctx.globalCompositeOperation = 'screen';
    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.2);
    aura.addColorStop(0, 'rgba(255, 212, 102, 0.52)');
    aura.addColorStop(1, 'rgba(255, 180, 50, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  const grad = ctx.createLinearGradient(-r, -r, r, r);
  grad.addColorStop(0, '#fff2b2');
  grad.addColorStop(0.5, '#f4b942');
  grad.addColorStop(1, '#a96b12');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fffce0';
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.28, r * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#663c06';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, r * 0.25);
  ctx.quadraticCurveTo(0, r * 0.45, r * 0.42, r * 0.25);
  ctx.stroke();

  ctx.fillStyle = '#d42c38';
  ctx.beginPath();
  ctx.ellipse(-r * 0.3, -r * 0.85, r * 0.28, r * 0.16, -0.35, 0, Math.PI * 2);
  ctx.ellipse(r * 0.3, -r * 0.85, r * 0.28, r * 0.16, 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawMagicGift(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  colorIndex: number,
  t: number,
  useVolumetrics: boolean
): void {
  const wraps = [
    { body: '#cf2b3b', ribbon: '#ffd56b' },
    { body: '#1f6f54', ribbon: '#ff9070' },
    { body: '#27598f', ribbon: '#fff0be' },
  ];
  const w = wraps[colorIndex % wraps.length];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 2.8) * 0.1);

  if (useVolumetrics) {
    ctx.globalCompositeOperation = 'screen';
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 2.7);
    aura.addColorStop(0, 'rgba(255, 224, 148, 0.58)');
    aura.addColorStop(1, 'rgba(255, 160, 80, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  const s = r * 1.65;
  ctx.fillStyle = w.body;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(-s / 2 - 2, -s / 2 - 2, s + 4, s * 0.28);

  ctx.fillStyle = w.ribbon;
  ctx.fillRect(-3.2, -s / 2 - 2, 6.4, s + 2);
  ctx.fillRect(-s / 2, -3.2, s, 6.4);

  ctx.strokeStyle = w.ribbon;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(-6, -s / 2 - 5, 6, 4, -0.4, 0, Math.PI * 2);
  ctx.ellipse(6, -s / 2 - 5, 6, 4, 0.4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawPowerUpOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  kind: 'SHIELD' | 'MAGNET' | 'SLEIGH_DASH',
  t: number,
  useVolumetrics: boolean
): void {
  const cfg = {
    SHIELD: { inner: '#aef0ff', outer: '#329cd8', glow: 'rgba(98, 214, 255, 0.58)' },
    MAGNET: { inner: '#ffcfdf', outer: '#d6456c', glow: 'rgba(255, 110, 148, 0.58)' },
    SLEIGH_DASH: { inner: '#fff3ba', outer: '#f08c28', glow: 'rgba(255, 186, 68, 0.68)' },
  }[kind];

  ctx.save();
  ctx.translate(x, y);

  if (useVolumetrics) {
    ctx.globalCompositeOperation = 'screen';
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 2.8);
    aura.addColorStop(0, cfg.glow);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.save();
  ctx.rotate(t * 2.2);
  ctx.strokeStyle = cfg.inner;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const orb = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
  orb.addColorStop(0, cfg.inner);
  orb.addColorStop(1, cfg.outer);
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  if (kind === 'SHIELD') {
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(7, -4);
    ctx.lineTo(6, 3);
    ctx.lineTo(0, 9);
    ctx.lineTo(-6, 3);
    ctx.lineTo(-7, -4);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'MAGNET') {
    ctx.beginPath();
    ctx.arc(0, 1, 6.5, Math.PI, 0, true);
    ctx.lineTo(6.5, -6);
    ctx.moveTo(-6.5, 1);
    ctx.lineTo(-6.5, -6);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fff9df';
    drawStarPath(ctx, 0, 0, 4, 9.5, 3.6);
    ctx.fill();
  }

  ctx.restore();
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function drawObstacles(
  ctx: CanvasRenderingContext2D,
  obstacles: Obstacle[],
  groundY: number,
  time: number,
  palette: BiomePalette,
  player: PlayerState,
  highDetail: boolean
): void {
  for (const o of obstacles) {
    if (o.shattered) continue;
    const distToLantern = o.x - (player.x + 26);
    const lanternRim = highDetail && distToLantern > -40 && distToLantern < 190
      ? Math.max(0, 1 - Math.abs(distToLantern - 40) / 150)
      : 0;

    switch (o.kind) {
      case 'GIFT_STACK':
        drawGiftStackObstacle(ctx, o, groundY, palette, lanternRim);
        break;
      case 'CANDY_ARCH':
        drawCandyArchObstacle(ctx, o, groundY, time, palette);
        break;
      case 'SNOWBALL':
        drawSnowballObstacle(ctx, o, groundY, lanternRim);
        break;
      case 'SNOWMAN':
        drawSnowmanObstacle(ctx, o, groundY, time, lanternRim);
        break;
      case 'FALLING_ICICLE':
        drawFallingIcicleObstacle(ctx, o, groundY, time);
        break;
      case 'HEARTH_LANTERN':
        drawHearthLanternObstacle(ctx, o, groundY, time);
        break;
    }
  }
}

function drawGiftStackObstacle(
  ctx: CanvasRenderingContext2D,
  o: Obstacle,
  groundY: number,
  palette: BiomePalette,
  lanternRim: number
): void {
  const baseY = groundY + o.y;
  const x = o.x;
  const w = o.width;
  const h = o.height;
  const topY = baseY - h;

  // Soft snow ground shadow
  ctx.fillStyle = 'rgba(10, 22, 38, 0.36)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, baseY + 3, w * 0.62, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const colorSets = [
    { box: '#8c1d2a', rib: '#f5cc6c', trim: '#c92e3e' },
    { box: '#194d3b', rib: '#f2e8cf', trim: '#287559' },
    { box: '#1c3e68', rib: '#f5c26b', trim: '#2c5c94' },
  ];
  const col = colorSets[o.variant % colorSets.length];

  // Tall festive wrapped pillar column
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, col.trim);
  grad.addColorStop(0.55, col.box);
  grad.addColorStop(1, '#10121e');
  ctx.fillStyle = grad;
  ctx.fillRect(x, topY + 20, w, Math.max(0, h - 20));

  // Diagonal candy-stripe or golden satin ribbon running vertically
  ctx.fillStyle = col.rib;
  ctx.fillRect(x + w * 0.5 - 5.5, topY + 20, 11, Math.max(0, h - 20));
  // Horizontal box band seams every 58px
  ctx.fillStyle = 'rgba(255, 232, 178, 0.24)';
  for (let by = topY + 64; by < baseY - 12; by += 58) {
    ctx.fillRect(x, by, w, 4);
  }

  // Overhanging festive lid collar marking the exact gate rim
  const lidW = w + 16;
  const lidX = x - 8;
  const lidGrad = ctx.createLinearGradient(lidX, topY, lidX + lidW, topY + 24);
  lidGrad.addColorStop(0, col.trim);
  lidGrad.addColorStop(0.7, col.box);
  lidGrad.addColorStop(1, '#16121d');
  ctx.fillStyle = lidGrad;
  ctx.beginPath();
  ctx.roundRect(lidX, topY, lidW, 24, 5);
  ctx.fill();

  // Golden ribbon bow band across lid
  ctx.fillStyle = col.rib;
  ctx.fillRect(x + w * 0.5 - 6.5, topY, 13, 24);
  // Crisp snow rim cap along top edge for unmistakable visibility
  ctx.fillStyle = palette.snowRim;
  ctx.beginPath();
  ctx.roundRect(lidX - 2, topY - 4, lidW + 4, 8.5, 4);
  ctx.fill();

  // Delicate warm glow dots on upper lip for volumetric readability
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = 'rgba(255, 224, 150, 0.65)';
  ctx.beginPath();
  ctx.arc(lidX + 8, topY + 12, 2.5, 0, Math.PI * 2);
  ctx.arc(lidX + lidW - 8, topY + 12, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Warm rim highlight from Santa's handheld lantern
  if (lanternRim > 0.05) {
    ctx.strokeStyle = `rgba(255, 226, 154, ${lanternRim * 0.72})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(lidX, topY);
    ctx.lineTo(lidX, topY + 24);
    ctx.moveTo(x, topY + 24);
    ctx.lineTo(x, baseY);
    ctx.stroke();
  }
}

function drawCandyArchObstacle(
  ctx: CanvasRenderingContext2D,
  o: Obstacle,
  groundY: number,
  time: number,
  palette: BiomePalette
): void {
  const x = o.x;
  const w = o.width;
  const bottomEdgeY = groundY + o.y;
  const topY = bottomEdgeY - o.height;

  // Vertical candy-cane hanging column extending cleanly to top of screen
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, topY, w, Math.max(0, o.height - 20));
  ctx.clip();

  ctx.fillStyle = '#f2ebe1';
  ctx.fillRect(x, topY, w, o.height);

  ctx.fillStyle = o.variant % 2 === 0 ? '#bd2432' : '#1f5c43';
  for (let sy = topY - w; sy < bottomEdgeY; sy += 34) {
    ctx.beginPath();
    ctx.moveTo(x - 10, sy);
    ctx.lineTo(x + w + 10, sy + 28);
    ctx.lineTo(x + w + 10, sy + 45);
    ctx.lineTo(x - 10, sy + 17);
    ctx.closePath();
    ctx.fill();
  }

  // Cylindrical depth shading
  const shade = ctx.createLinearGradient(x, 0, x + w, 0);
  shade.addColorStop(0, 'rgba(255,255,255,0.24)');
  shade.addColorStop(0.55, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(10, 12, 22, 0.54)');
  ctx.fillStyle = shade;
  ctx.fillRect(x, topY, w, o.height);
  ctx.restore();

  // Overhanging lower collar framing the upper edge of the flight gap
  const collarW = w + 16;
  const collarX = x - 8;
  ctx.fillStyle = o.variant % 2 === 0 ? '#961926' : '#143d2c';
  ctx.beginPath();
  ctx.roundRect(collarX, bottomEdgeY - 24, collarW, 24, 5);
  ctx.fill();

  // Crisp gold trim stripe on collar
  ctx.fillStyle = '#f2c86e';
  ctx.fillRect(collarX + 2, bottomEdgeY - 13, collarW - 4, 4);

  // Subtle crystalline frosted icicles hanging slightly from collar corners
  ctx.fillStyle = palette.snowRim;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(collarX + 6, bottomEdgeY);
  ctx.lineTo(collarX + 16, bottomEdgeY);
  ctx.lineTo(collarX + 11, bottomEdgeY + 9);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(collarX + collarW - 16, bottomEdgeY);
  ctx.lineTo(collarX + collarW - 6, bottomEdgeY);
  ctx.lineTo(collarX + collarW - 11, bottomEdgeY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Warm fairy marker bulbs at collar edges so gap clearance glows in the dark
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const pulse = 0.78 + 0.22 * Math.sin(time * 5 + o.phase);
  for (const lx of [collarX + 8, collarX + collarW - 8]) {
    const glow = ctx.createRadialGradient(lx, bottomEdgeY - 4, 2, lx, bottomEdgeY - 4, 28);
    glow.addColorStop(0, `rgba(255, 224, 150, ${0.58 * pulse})`);
    glow.addColorStop(1, 'rgba(255, 175, 65, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, bottomEdgeY - 4, 28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSnowballObstacle(
  ctx: CanvasRenderingContext2D,
  o: Obstacle,
  groundY: number,
  lanternRim: number
): void {
  const r = o.width * 0.5;
  const cx = o.x + r;
  const cy = groundY + o.y - r;

  ctx.fillStyle = 'rgba(10, 22, 38, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 4, r * 0.9, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(o.rotation);

  const ball = ctx.createRadialGradient(-r * 0.28, -r * 0.32, r * 0.12, 0, 0, r);
  ball.addColorStop(0, '#ffffff');
  ball.addColorStop(0.58, '#c7dced');
  ball.addColorStop(1, '#587899');
  ctx.fillStyle = ball;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(72, 104, 138, 0.3)';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.3;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (lanternRim > 0.05) {
    ctx.strokeStyle = `rgba(255, 222, 148, ${lanternRim * 0.55})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, Math.PI * 0.72, Math.PI * 1.32);
    ctx.stroke();
  }
}

function drawSnowmanObstacle(
  ctx: CanvasRenderingContext2D,
  o: Obstacle,
  groundY: number,
  time: number,
  lanternRim: number
): void {
  const baseY = groundY + o.y;
  const cx = o.x + o.width * 0.5;
  const wobble = Math.sin(time * 4.5 + o.phase) * 0.055;

  ctx.fillStyle = 'rgba(10, 22, 38, 0.36)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 3, o.width * 0.56, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, baseY);
  ctx.rotate(wobble);

  ctx.strokeStyle = '#3b2418';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, -48);
  ctx.lineTo(-34, -64);
  ctx.moveTo(-26, -57);
  ctx.lineTo(-30, -70);
  ctx.moveTo(16, -48);
  ctx.lineTo(34, -60);
  ctx.stroke();

  const gBot = ctx.createRadialGradient(-8, -28, 4, 0, -24, 26);
  gBot.addColorStop(0, '#ffffff');
  gBot.addColorStop(1, '#7999b8');
  ctx.fillStyle = gBot;
  ctx.beginPath();
  ctx.arc(0, -24, 25, 0, Math.PI * 2);
  ctx.fill();

  const gMid = ctx.createRadialGradient(-6, -56, 3, 0, -54, 19);
  gMid.addColorStop(0, '#ffffff');
  gMid.addColorStop(1, '#7e9eba');
  ctx.fillStyle = gMid;
  ctx.beginPath();
  ctx.arc(0, -54, 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#181c24';
  ctx.beginPath();
  ctx.arc(-4, -56, 2.8, 0, Math.PI * 2);
  ctx.arc(-4, -46, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#cf2a38';
  ctx.beginPath();
  ctx.roundRect(-16, -71, 32, 8, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -65);
  ctx.lineTo(18 + Math.sin(time * 7 + o.phase) * 4, -46);
  ctx.lineTo(10 + Math.sin(time * 7 + o.phase) * 4, -46);
  ctx.closePath();
  ctx.fill();

  const gHead = ctx.createRadialGradient(-5, -86, 2, 0, -82, 15);
  gHead.addColorStop(0, '#ffffff');
  gHead.addColorStop(1, '#85a5c4');
  ctx.fillStyle = gHead;
  ctx.beginPath();
  ctx.arc(0, -82, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1a1620';
  ctx.beginPath();
  ctx.arc(-6, -85, 2.3, 0, Math.PI * 2);
  ctx.arc(2, -85, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f27824';
  ctx.beginPath();
  ctx.moveTo(-2, -82);
  ctx.lineTo(-19, -79);
  ctx.lineTo(-2, -76);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1a1c28';
  ctx.fillRect(-17, -97, 34, 4.5);
  ctx.fillRect(-11, -116, 22, 20);
  ctx.fillStyle = '#c82834';
  ctx.fillRect(-11, -102, 22, 5);

  if (lanternRim > 0.05) {
    ctx.strokeStyle = `rgba(255, 222, 148, ${lanternRim * 0.55})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, -24, 24.5, Math.PI * 0.72, Math.PI * 1.28);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFallingIcicleObstacle(
  ctx: CanvasRenderingContext2D,
  o: Obstacle,
  groundY: number,
  time: number
): void {
  const cx = o.x + o.width * 0.5;
  const tipY = groundY + o.y;
  const topY = tipY - o.height;

  if (!o.triggered) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const shimmer = 0.5 + 0.5 * Math.sin(time * 9 + o.phase);
    const glow = ctx.createRadialGradient(cx, tipY, 2, cx, tipY, 26);
    glow.addColorStop(0, `rgba(170, 234, 255, ${0.55 * shimmer})`);
    glow.addColorStop(1, 'rgba(120, 210, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, tipY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(120, 205, 255, 0.24)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 3, o.width * 0.65, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createLinearGradient(o.x, topY, o.x + o.width, tipY);
  grad.addColorStop(0, '#eefaff');
  grad.addColorStop(0.55, '#8ad5f0');
  grad.addColorStop(1, '#3176a1');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.moveTo(cx - o.width * 0.42, topY);
  ctx.lineTo(cx + o.width * 0.42, topY);
  ctx.lineTo(cx, tipY);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - o.width * 0.55, topY + 4);
  ctx.lineTo(cx - o.width * 0.14, topY + 4);
  ctx.lineTo(cx - o.width * 0.34, tipY - o.height * 0.32);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + o.width * 0.14, topY + 4);
  ctx.lineTo(cx + o.width * 0.55, topY + 4);
  ctx.lineTo(cx + o.width * 0.34, tipY - o.height * 0.38);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 5, topY + 6);
  ctx.lineTo(cx - 1, tipY - 12);
  ctx.stroke();
}

function drawHearthLanternObstacle(
  ctx: CanvasRenderingContext2D,
  o: Obstacle,
  groundY: number,
  time: number
): void {
  const baseY = groundY + o.y;
  const cx = o.x + o.width * 0.5;
  const flicker = 0.85 + 0.15 * Math.sin(time * 11 + o.phase);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const glow = ctx.createRadialGradient(cx, baseY - o.height * 0.68, 6, cx, baseY - o.height * 0.68, 82);
  glow.addColorStop(0, `rgba(255, 198, 92, ${0.6 * flicker})`);
  glow.addColorStop(0.5, `rgba(255, 112, 42, ${0.24 * flicker})`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, baseY - o.height * 0.68, 82, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#1c1820';
  ctx.fillRect(cx - 16, baseY - 10, 32, 10);
  ctx.beginPath();
  ctx.moveTo(cx - 6, baseY - 10);
  ctx.lineTo(cx + 6, baseY - 10);
  ctx.lineTo(cx + 18, baseY - 40);
  ctx.lineTo(cx - 18, baseY - 40);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2d2630';
  ctx.beginPath();
  ctx.roundRect(cx - 22, baseY - 46, 44, 10, 4);
  ctx.fill();

  const fh = 28 * flicker;
  ctx.fillStyle = '#ff6b22';
  ctx.beginPath();
  ctx.moveTo(cx - 15, baseY - 44);
  ctx.quadraticCurveTo(cx - 8, baseY - 46 - fh * 0.9, cx, baseY - 44 - fh * 1.15);
  ctx.quadraticCurveTo(cx + 8, baseY - 46 - fh * 0.9, cx + 15, baseY - 44);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffe278';
  ctx.beginPath();
  ctx.moveTo(cx - 9, baseY - 44);
  ctx.quadraticCurveTo(cx, baseY - 44 - fh * 0.85, cx + 9, baseY - 44);
  ctx.closePath();
  ctx.fill();
}

function drawPlayerShadow(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  groundY: number
): void {
  const heightAbove = Math.max(0, -p.y);
  const scale = Math.max(0.32, 1 - heightAbove / 280);
  const alpha = Math.max(0.1, 0.36 * scale);
  ctx.fillStyle = `rgba(10, 22, 38, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(p.x, groundY + 4, (p.isSliding ? 36 : 24) * scale, 6.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  groundY: number,
  time: number,
  speed: number,
  isTitle: boolean,
  useVolumetrics: boolean
): void {
  const feetY = groundY + p.y;
  const dashActive = p.dashTimer > 0;

  if (dashActive && useVolumetrics) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const trail = ctx.createLinearGradient(p.x - 165, feetY - 42, p.x + 48, feetY - 42);
    trail.addColorStop(0, 'rgba(255, 130, 36, 0)');
    trail.addColorStop(0.65, 'rgba(255, 198, 72, 0.45)');
    trail.addColorStop(1, 'rgba(255, 248, 200, 0.8)');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(p.x + 42, feetY - 42);
    ctx.lineTo(p.x - 165, feetY - 82);
    ctx.lineTo(p.x - 140, feetY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawScarfChain(ctx, p.scarf, dashActive ? '#ffe078' : '#f2c14e', 9);
  drawScarfChain(ctx, p.cape, '#9e1928', 11);

  ctx.save();
  ctx.translate(p.x, feetY - 26);

  // Classic Flappy Bird pitch response: nose-up on flap, gentle dive when falling!
  const pitch = isTitle
    ? Math.sin(time * 2.2) * 0.1
    : dashActive
      ? 0.04
      : Math.max(-0.44, Math.min(0.62, p.vy / 820));
  ctx.rotate(pitch);
  ctx.scale(p.squashX, p.squashY);
  ctx.translate(0, 26);

  // Shimmering golden starlight wing flutter behind Santa!
  const wingBeat = Math.sin(time * (dashActive ? 22 : p.vy < 0 ? 24 : 9));
  ctx.save();
  ctx.translate(-8, -48);
  ctx.rotate(-0.42 + wingBeat * 0.42);
  ctx.globalCompositeOperation = useVolumetrics ? 'screen' : 'source-over';
  ctx.fillStyle = dashActive ? 'rgba(255, 232, 138, 0.85)' : 'rgba(255, 240, 192, 0.68)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-18, -22, -32, -8);
  ctx.quadraticCurveTo(-18, 2, -2, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Tucked buoyant flying leg gait
  const stride = Math.sin(time * 6) * 0.18 + 0.52;
  const oppStride = Math.sin(time * 6 + Math.PI) * 0.18 + 0.25;

  drawLeg(ctx, oppStride, '#1c1822', '#261e26', -4);

  ctx.save();
  ctx.translate(-19, -46 + (p.isGrounded ? Math.sin(p.runCycle * 2) * 2.5 : -2));
  ctx.rotate(-0.35 + (dashActive ? -0.25 : 0));
  ctx.fillStyle = '#7e5232';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 19, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b07a4b';
  ctx.beginPath();
  ctx.ellipse(-4, -5, 6, 9, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8ba4c';
  ctx.fillRect(-5, -16, 10, 4);
  ctx.restore();

  const coatGrad = ctx.createLinearGradient(-16, -64, 18, -16);
  coatGrad.addColorStop(0, dashActive ? '#ff5946' : '#dc2e3d');
  coatGrad.addColorStop(1, '#7a101d');
  ctx.fillStyle = p.hitFlash > 0 ? '#ffffff' : coatGrad;
  ctx.beginPath();
  ctx.moveTo(-14, -56);
  ctx.lineTo(13, -56);
  ctx.lineTo(18, -22);
  ctx.lineTo(-19, -22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f5f2eb';
  ctx.beginPath();
  ctx.roundRect(-20, -25, 39, 8.5, 4);
  ctx.fill();
  ctx.fillRect(4, -55, 6, 32);

  ctx.fillStyle = '#201818';
  ctx.fillRect(-16, -38, 32, 6);
  ctx.fillStyle = '#f8cb5e';
  ctx.fillRect(1, -40, 9, 10);
  ctx.fillStyle = '#201818';
  ctx.fillRect(4, -37, 3, 4);

  drawLeg(ctx, stride, '#141219', '#1e161d', 4);

  ctx.fillStyle = '#f4c7aa';
  ctx.beginPath();
  ctx.arc(3, -64, 11.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(220, 82, 82, 0.35)';
  ctx.beginPath();
  ctx.arc(8, -62, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b141a';
  ctx.beginPath();
  ctx.arc(8.5, -66, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f7f4ee';
  ctx.beginPath();
  ctx.moveTo(0, -61);
  ctx.quadraticCurveTo(16, -60, 14, -49);
  ctx.quadraticCurveTo(6, -42, -4, -48);
  ctx.quadraticCurveTo(-8, -56, 0, -61);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#c82434';
  ctx.beginPath();
  ctx.moveTo(-10, -70);
  ctx.quadraticCurveTo(-6, -88, -22 - Math.sin(time * 8) * 3, -76);
  ctx.lineTo(13, -70);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f7f4ee';
  ctx.beginPath();
  ctx.roundRect(-12, -73, 27, 7, 3.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-23 - Math.sin(time * 8) * 3, -75, 5, 0, Math.PI * 2);
  ctx.fill();

  const armSwing = p.isGrounded ? Math.sin(p.runCycle + Math.PI) * 0.38 : -0.4;
  ctx.save();
  ctx.translate(6, -50);
  ctx.rotate(armSwing - 0.15);
  ctx.fillStyle = '#c62434';
  ctx.beginPath();
  ctx.roundRect(-4, -3, 18, 9, 4.5);
  ctx.fill();
  ctx.fillStyle = '#f5f2eb';
  ctx.fillRect(11, -3.5, 4.5, 10);
  ctx.fillStyle = '#241c1d';
  ctx.beginPath();
  ctx.arc(17, 1, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(18, 7);
  ctx.fillStyle = '#201818';
  ctx.fillRect(-4, -2, 8, 2.5);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(-3.5, 0.5, 7, 8);
  if (useVolumetrics) {
    ctx.globalCompositeOperation = 'screen';
    const lGlow = ctx.createRadialGradient(0, 4, 2, 0, 4, 52);
    lGlow.addColorStop(0, 'rgba(255, 224, 140, 0.7)');
    lGlow.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = lGlow;
    ctx.beginPath();
    ctx.arc(0, 4, 52, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();

  if (p.shieldActive) {
    ctx.save();
    const sy = feetY - (p.isSliding ? 22 : 42);
    const pulse = 1 + Math.sin(time * 6) * 0.04;
    const rad = (p.isSliding ? 36 : 48) * pulse;
    if (useVolumetrics) {
      ctx.globalCompositeOperation = 'screen';
      const sg = ctx.createRadialGradient(p.x, sy, rad * 0.55, p.x, sy, rad * 1.12);
      sg.addColorStop(0, 'rgba(130, 232, 255, 0.04)');
      sg.addColorStop(0.8, 'rgba(130, 232, 255, 0.34)');
      sg.addColorStop(1, 'rgba(180, 245, 255, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(p.x, sy, rad * 1.12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(176, 242, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(p.x, sy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (p.magnetTimer > 0) {
    ctx.save();
    const my = feetY - 40;
    const ringR = 54 + ((time * 90) % 44);
    const alpha = (1 - (ringR - 54) / 44) * 0.35;
    ctx.strokeStyle = `rgba(255, 162, 184, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, my, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  angle: number,
  pantsColor: string,
  bootColor: string,
  offsetX: number
): void {
  ctx.save();
  ctx.translate(offsetX, -23);
  ctx.rotate(angle * 0.65);
  ctx.fillStyle = pantsColor;
  ctx.beginPath();
  ctx.roundRect(-5, 0, 10, 16, 4);
  ctx.fill();

  ctx.fillStyle = bootColor;
  ctx.beginPath();
  ctx.roundRect(-5.5, 13, 14.5, 10, 4);
  ctx.fill();
  ctx.restore();
}

function drawScarfChain(
  ctx: CanvasRenderingContext2D,
  nodes: Array<{ x: number; y: number }>,
  color: string,
  baseWidth: number
): void {
  if (nodes.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < nodes.length - 1; i++) {
    ctx.lineWidth = Math.max(2, baseWidth * (1 - i / nodes.length));
    ctx.beginPath();
    ctx.moveTo(nodes[i].x, nodes[i].y);
    ctx.lineTo(nodes[i + 1].x, nodes[i + 1].y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const pt of particles) {
    if (!pt.active) continue;
    const t = pt.life / pt.maxLife;
    const alpha = Math.max(0, (1 - t) * pt.alpha);
    ctx.save();
    if (pt.additive) ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);

    if (pt.shape === 'RING') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = Math.max(1, 3.5 * (1 - t));
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (0.4 + t * 1.4), 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.shape === 'STAR') {
      ctx.fillStyle = pt.color;
      drawStarPath(ctx, 0, 0, 4, pt.size * (1 - t * 0.4), pt.size * 0.35);
      ctx.fill();
    } else if (pt.shape === 'SPARK') {
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size * 1.4, -pt.size * 0.3, pt.size * 2.8, pt.size * 0.6);
    } else if (pt.shape === 'RIBBON') {
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size, -pt.size * 0.4, pt.size * 2, pt.size * 0.8);
    } else if (pt.shape === 'CHUNK') {
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size * 0.5, -pt.size * 0.5, pt.size, pt.size);
    } else {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (pt.shape === 'SNOW' ? 1 : 1 - t * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawSpeedLines(
  ctx: CanvasRenderingContext2D,
  W: number,
  groundY: number,
  speed: number,
  dashActive: boolean,
  time: number
): void {
  const intensity = dashActive ? 1 : Math.max(0, (speed - 560) / 360);
  if (intensity <= 0.02) return;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const count = dashActive ? 14 : 6;
  for (let i = 0; i < count; i++) {
    const seed = (i * 97 + time * 1400) % (W + 300);
    const lx = W + 150 - seed;
    const ly = 55 + ((i * 131) % Math.max(100, groundY - 80));
    const len = dashActive ? 120 + (i % 4) * 45 : 70 + (i % 3) * 30;
    ctx.strokeStyle = dashActive
      ? `rgba(255, 224, 138, ${0.22 * intensity})`
      : `rgba(204, 232, 255, ${0.14 * intensity})`;
    ctx.lineWidth = dashActive ? 2.2 : 1.2;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx - len, ly);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCallouts(ctx: CanvasRenderingContext2D, callouts: FloatingCallout[]): void {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const c of callouts) {
    const t = c.life / c.maxLife;
    const alpha = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
    ctx.globalAlpha = Math.max(0, alpha);
    const sz = Math.round(18 * c.scale);
    ctx.font = `700 ${sz}px "Fraunces", Georgia, serif`;
    ctx.fillStyle = 'rgba(8, 16, 28, 0.72)';
    ctx.fillText(c.text, c.x, c.y + 2);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
  }
  ctx.restore();
}
