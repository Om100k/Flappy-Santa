import type { BiomePalette } from './types';

export const BIOME_PALETTES: BiomePalette[] = [
  {
    name: 'Midnight Alpine',
    skyTop: '#050c19',
    skyMid: '#0d2238',
    skyBottom: '#1c394d',
    vistaTint: '#08182a',
    vistaTintAlpha: 0.14,
    auroraA: 'rgba(64, 214, 158, 0.36)',
    auroraB: 'rgba(116, 232, 186, 0.24)',
    auroraC: 'rgba(245, 200, 108, 0.20)',
    moonColor: '#fff8e7',
    moonHalo: 'rgba(218, 235, 255, 0.22)',
    ridgeFar: '#16293d',
    ridgeMid: '#112233',
    ridgeNear: '#0b1826',
    mistColor: 'rgba(148, 192, 218, 0.16)',
    snowTop: '#d7e7f4',
    snowBody: '#95b2ca',
    snowDeep: '#20364c',
    snowRim: '#f6fbff',
    lampGlow: '#ffbc5a',
    cabinWindow: '#ffd37c',
    vignetteColor: 'rgba(3, 8, 18, 0.56)',
  },
  {
    name: 'Aurora Frost',
    skyTop: '#04121b',
    skyMid: '#092a36',
    skyBottom: '#14444a',
    vistaTint: '#073136',
    vistaTintAlpha: 0.28,
    auroraA: 'rgba(56, 235, 196, 0.44)',
    auroraB: 'rgba(128, 148, 255, 0.28)',
    auroraC: 'rgba(242, 128, 188, 0.22)',
    moonColor: '#eef8ff',
    moonHalo: 'rgba(170, 236, 230, 0.25)',
    ridgeFar: '#113340',
    ridgeMid: '#0c2630',
    ridgeNear: '#081b24',
    mistColor: 'rgba(130, 224, 214, 0.16)',
    snowTop: '#cdeef0',
    snowBody: '#7daeb8',
    snowDeep: '#183842',
    snowRim: '#eefeff',
    lampGlow: '#ffd070',
    cabinWindow: '#ffdf92',
    vignetteColor: 'rgba(2, 14, 18, 0.56)',
  },
  {
    name: 'Gingerbread Twilight',
    skyTop: '#160d21',
    skyMid: '#361f38',
    skyBottom: '#6a3843',
    vistaTint: '#4b202f',
    vistaTintAlpha: 0.34,
    auroraA: 'rgba(255, 178, 108, 0.32)',
    auroraB: 'rgba(242, 118, 136, 0.24)',
    auroraC: 'rgba(255, 224, 138, 0.22)',
    moonColor: '#fff0d4',
    moonHalo: 'rgba(255, 204, 152, 0.28)',
    ridgeFar: '#322036',
    ridgeMid: '#24172b',
    ridgeNear: '#191020',
    mistColor: 'rgba(232, 162, 138, 0.16)',
    snowTop: '#eedbd5',
    snowBody: '#b69099',
    snowDeep: '#3a2234',
    snowRim: '#fff2ec',
    lampGlow: '#ffaa44',
    cabinWindow: '#ffcf6e',
    vignetteColor: 'rgba(18, 7, 16, 0.56)',
  },
  {
    name: 'Starlight Blizzard',
    skyTop: '#050b1d',
    skyMid: '#0d1d42',
    skyBottom: '#213a66',
    vistaTint: '#0d2252',
    vistaTintAlpha: 0.32,
    auroraA: 'rgba(140, 196, 255, 0.36)',
    auroraB: 'rgba(255, 214, 130, 0.22)',
    auroraC: 'rgba(196, 162, 255, 0.20)',
    moonColor: '#f6f9ff',
    moonHalo: 'rgba(196, 218, 255, 0.30)',
    ridgeFar: '#1a2e52',
    ridgeMid: '#13223e',
    ridgeNear: '#0b162a',
    mistColor: 'rgba(186, 210, 245, 0.22)',
    snowTop: '#dde8f8',
    snowBody: '#8fa9cc',
    snowDeep: '#1d3254',
    snowRim: '#ffffff',
    lampGlow: '#ffbe66',
    cabinWindow: '#ffd988',
    vignetteColor: 'rgba(4, 8, 24, 0.60)',
  },
];

function parseColor(input: string): [number, number, number, number] {
  if (input.startsWith('#')) {
    const hex = input.slice(1);
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return [r, g, b, 1];
  }
  const m = input.match(/[\d.]+/g);
  if (m && m.length >= 3) {
    return [Number(m[0]), Number(m[1]), Number(m[2]), m.length >= 4 ? Number(m[3]) : 1];
  }
  return [0, 0, 0, 1];
}

export function lerpColor(a: string, b: string, t: number): string {
  const ca = parseColor(a);
  const cb = parseColor(b);
  const r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
  const g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
  const bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
  const al = +(ca[3] + (cb[3] - ca[3]) * t).toFixed(3);
  return al >= 0.999 ? `rgb(${r},${g},${bl})` : `rgba(${r},${g},${bl},${al})`;
}

export function blendBiomePalettes(a: BiomePalette, b: BiomePalette, t: number): BiomePalette {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    name: clamped < 0.5 ? a.name : b.name,
    skyTop: lerpColor(a.skyTop, b.skyTop, clamped),
    skyMid: lerpColor(a.skyMid, b.skyMid, clamped),
    skyBottom: lerpColor(a.skyBottom, b.skyBottom, clamped),
    vistaTint: lerpColor(a.vistaTint, b.vistaTint, clamped),
    vistaTintAlpha: a.vistaTintAlpha + (b.vistaTintAlpha - a.vistaTintAlpha) * clamped,
    auroraA: lerpColor(a.auroraA, b.auroraA, clamped),
    auroraB: lerpColor(a.auroraB, b.auroraB, clamped),
    auroraC: lerpColor(a.auroraC, b.auroraC, clamped),
    moonColor: lerpColor(a.moonColor, b.moonColor, clamped),
    moonHalo: lerpColor(a.moonHalo, b.moonHalo, clamped),
    ridgeFar: lerpColor(a.ridgeFar, b.ridgeFar, clamped),
    ridgeMid: lerpColor(a.ridgeMid, b.ridgeMid, clamped),
    ridgeNear: lerpColor(a.ridgeNear, b.ridgeNear, clamped),
    mistColor: lerpColor(a.mistColor, b.mistColor, clamped),
    snowTop: lerpColor(a.snowTop, b.snowTop, clamped),
    snowBody: lerpColor(a.snowBody, b.snowBody, clamped),
    snowDeep: lerpColor(a.snowDeep, b.snowDeep, clamped),
    snowRim: lerpColor(a.snowRim, b.snowRim, clamped),
    lampGlow: lerpColor(a.lampGlow, b.lampGlow, clamped),
    cabinWindow: lerpColor(a.cabinWindow, b.cabinWindow, clamped),
    vignetteColor: lerpColor(a.vignetteColor, b.vignetteColor, clamped),
  };
}
