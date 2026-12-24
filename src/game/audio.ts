// Procedural Web Audio holiday music sequencer and foley synthesizer

export interface HolidayTrack {
  id: string;
  name: string;
  bpm: number;
  // Each note: [midiNote | 0 for rest, beatsDuration]
  melody: Array<[number, number]>;
  // Each chord: [midiNotes[], beatsDuration]
  chords: Array<[number[], number]>;
  // Bassline: [midiNote | 0, beatsDuration]
  bass: Array<[number, number]>;
  beatsPerBar: number;
}

const NOTE_FREQ = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

// Accurate public-domain holiday carol arrangements
export const HOLIDAY_TRACKS: HolidayTrack[] = [
  {
    id: 'jingle',
    name: 'Jingle Bells',
    bpm: 138,
    beatsPerBar: 4,
    melody: [
      // Bar 1-4: Jingle bells, jingle bells, jingle all the way
      [64, 1], [64, 1], [64, 2],
      [64, 1], [64, 1], [64, 2],
      [64, 1], [67, 1], [60, 1.5], [62, 0.5],
      [64, 4],
      // Bar 5-8: Oh what fun it is to ride
      [65, 1], [65, 1], [65, 1.5], [65, 0.5],
      [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
      [64, 1], [62, 1], [62, 1], [64, 1],
      [62, 2], [67, 2],
      // Bar 9-12
      [64, 1], [64, 1], [64, 2],
      [64, 1], [64, 1], [64, 2],
      [64, 1], [67, 1], [60, 1.5], [62, 0.5],
      [64, 4],
      // Bar 13-16
      [65, 1], [65, 1], [65, 1.5], [65, 0.5],
      [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
      [67, 1], [67, 1], [65, 1], [62, 1],
      [60, 4],
    ],
    chords: [
      [[48, 52, 55], 4], [[48, 52, 55], 4], [[48, 52, 55], 4], [[48, 52, 55], 4],
      [[41, 45, 48], 4], [[48, 52, 55], 4], [[50, 54, 57], 4], [[43, 47, 50], 4],
      [[48, 52, 55], 4], [[48, 52, 55], 4], [[48, 52, 55], 4], [[48, 52, 55], 4],
      [[41, 45, 48], 4], [[48, 52, 55], 4], [[43, 47, 53], 4], [[48, 52, 55], 4],
    ],
    bass: [
      [36, 2], [43, 2], [36, 2], [43, 2], [36, 2], [43, 2], [36, 2], [40, 2],
      [41, 2], [48, 2], [36, 2], [43, 2], [38, 2], [45, 2], [43, 2], [38, 2],
      [36, 2], [43, 2], [36, 2], [43, 2], [36, 2], [43, 2], [36, 2], [40, 2],
      [41, 2], [48, 2], [36, 2], [43, 2], [43, 2], [47, 2], [36, 2], [43, 2],
    ],
  },
  {
    id: 'deck',
    name: 'Deck the Halls',
    bpm: 132,
    beatsPerBar: 4,
    melody: [
      [67, 1.5], [65, 0.5], [64, 1], [62, 1],
      [60, 1], [62, 1], [64, 1], [60, 1],
      [62, 0.5], [64, 0.5], [65, 0.5], [62, 0.5], [64, 1.5], [62, 0.5],
      [60, 1], [59, 1], [60, 2],
      [67, 1.5], [65, 0.5], [64, 1], [62, 1],
      [60, 1], [62, 1], [64, 1], [60, 1],
      [62, 0.5], [64, 0.5], [65, 0.5], [62, 0.5], [64, 1.5], [62, 0.5],
      [60, 1], [59, 1], [60, 2],
      // Middle: 'Tis the season...
      [62, 1.5], [64, 0.5], [65, 1], [62, 1],
      [64, 1.5], [65, 0.5], [67, 1], [62, 1],
      [64, 0.5], [66, 0.5], [67, 1], [69, 0.5], [71, 0.5], [72, 1],
      [71, 1], [69, 1], [67, 2],
      [67, 1.5], [65, 0.5], [64, 1], [62, 1],
      [60, 1], [62, 1], [64, 1], [60, 1],
      [69, 0.5], [69, 0.5], [69, 0.5], [69, 0.5], [67, 1.5], [65, 0.5],
      [64, 1], [62, 1], [60, 2],
    ],
    chords: [
      [[48, 52, 55], 4], [[48, 52, 55], 4], [[41, 45, 50], 2], [[43, 47, 53], 2], [[48, 52, 55], 4],
      [[48, 52, 55], 4], [[48, 52, 55], 4], [[41, 45, 50], 2], [[43, 47, 53], 2], [[48, 52, 55], 4],
      [[43, 47, 50], 4], [[48, 52, 55], 4], [[50, 54, 57], 4], [[43, 47, 50], 4],
      [[48, 52, 55], 4], [[48, 52, 55], 4], [[41, 45, 48], 2], [[43, 47, 53], 2], [[48, 52, 55], 4],
    ],
    bass: [
      [36, 2], [43, 2], [36, 2], [40, 2], [41, 2], [43, 2], [36, 2], [43, 2],
      [36, 2], [43, 2], [36, 2], [40, 2], [41, 2], [43, 2], [36, 2], [43, 2],
      [43, 2], [38, 2], [36, 2], [43, 2], [38, 2], [45, 2], [43, 2], [38, 2],
      [36, 2], [43, 2], [36, 2], [40, 2], [41, 2], [43, 2], [36, 2], [43, 2],
    ],
  },
  {
    id: 'merry',
    name: 'We Wish You',
    bpm: 144,
    beatsPerBar: 3,
    melody: [
      [60, 1],
      [65, 1], [65, 0.5], [67, 0.5], [65, 0.5], [64, 0.5],
      [62, 1], [62, 1], [62, 1],
      [67, 1], [67, 0.5], [69, 0.5], [67, 0.5], [65, 0.5],
      [64, 1], [60, 1], [60, 1],
      [69, 1], [69, 0.5], [70, 0.5], [69, 0.5], [67, 0.5],
      [65, 1], [62, 1], [60, 0.5], [60, 0.5],
      [62, 1], [67, 1], [64, 1],
      [65, 2], [60, 1],
      [65, 1], [65, 1], [65, 1],
      [64, 2], [64, 1],
      [65, 1], [64, 1], [62, 1],
      [60, 2], [67, 1],
      [69, 1], [67, 1], [65, 1],
      [72, 1], [60, 1], [60, 0.5], [60, 0.5],
      [62, 1], [67, 1], [64, 1],
      [65, 2],
    ],
    chords: [
      [[41, 45, 48], 1],
      [[41, 45, 48], 3], [[46, 50, 53], 3], [[48, 52, 55], 3], [[41, 45, 48], 3],
      [[50, 53, 57], 3], [[46, 50, 53], 3], [[48, 52, 55], 3], [[41, 45, 48], 3],
      [[41, 45, 48], 3], [[48, 52, 55], 3], [[46, 50, 53], 3], [[48, 52, 55], 3],
      [[41, 45, 48], 3], [[46, 50, 53], 3], [[48, 52, 55], 3], [[41, 45, 48], 2],
    ],
    bass: [
      [36, 1],
      [41, 3], [34, 3], [36, 3], [41, 3],
      [38, 3], [34, 3], [36, 3], [41, 3],
      [41, 3], [36, 3], [34, 3], [36, 3],
      [41, 3], [34, 3], [36, 3], [41, 2],
    ],
  },
];

// Pentatonic bell pickup scale (C6, D6, E6, G6, A6, C7, D7, E7)
const BELL_SCALE = [84, 86, 88, 91, 93, 96, 98, 100];

export class HolidayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicMuted = false;
  private sfxMuted = false;
  private trackIndex = 0;
  private isPlaying = false;
  private intensity = 0; // 0..1 based on speed & combo
  private schedulerTimer: number | null = null;

  // Sequencer cursors
  private nextMelTime = 0;
  private melIdx = 0;
  private nextChordTime = 0;
  private chordIdx = 0;
  private nextBassTime = 0;
  private bassIdx = 0;
  private nextPercTime = 0;
  private percBeat = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 6500;
      this.musicFilter.Q.value = 0.7;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicMuted ? 0 : 0.34;
      this.musicGain.connect(this.musicFilter);
      this.musicFilter.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxMuted ? 0 : 0.56;
      this.sfxGain.connect(this.masterGain);

      // Build reusable white noise buffer for sleigh bells & snow crunches
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 1.5;
      this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.isPlaying) {
      this.startMusic();
    }
  }

  public getTrackIndex(): number {
    return this.trackIndex;
  }

  public getTrackName(): string {
    return HOLIDAY_TRACKS[this.trackIndex].name;
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public setMoodFilter(open: boolean): void {
    if (!this.ctx || !this.musicFilter || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.musicFilter.frequency.setTargetAtTime(open ? 7800 : 1200, now, 0.25);
    const targetGain = this.musicMuted ? 0 : open ? 0.34 : 0.20;
    this.musicGain.gain.setTargetAtTime(targetGain, now, 0.2);
  }

  public setIntensity(val: number): void {
    this.intensity = Math.max(0, Math.min(1, val));
  }

  public toggleMusicMute(): boolean {
    this.musicMuted = !this.musicMuted;
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.musicMuted ? 0 : 0.34, this.ctx.currentTime, 0.08);
    }
    return this.musicMuted;
  }

  public toggleSfxMute(): boolean {
    this.sfxMuted = !this.sfxMuted;
    if (this.ctx && this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxMuted ? 0 : 0.56, this.ctx.currentTime, 0.05);
    }
    return this.sfxMuted;
  }

  public nextTrack(): number {
    this.trackIndex = (this.trackIndex + 1) % HOLIDAY_TRACKS.length;
    this.resetCursors();
    return this.trackIndex;
  }

  public setTrack(idx: number): void {
    const safeIdx = ((idx % HOLIDAY_TRACKS.length) + HOLIDAY_TRACKS.length) % HOLIDAY_TRACKS.length;
    if (safeIdx === this.trackIndex && this.isPlaying) return;
    this.trackIndex = safeIdx;
    this.resetCursors();
  }

  private resetCursors(): void {
    if (!this.ctx) return;
    const start = this.ctx.currentTime + 0.08;
    this.nextMelTime = start;
    this.nextChordTime = start;
    this.nextBassTime = start;
    this.nextPercTime = start;
    this.melIdx = 0;
    this.chordIdx = 0;
    this.bassIdx = 0;
    this.percBeat = 0;
  }

  private startMusic(): void {
    if (!this.ctx || this.isPlaying) return;
    this.isPlaying = true;
    this.resetCursors();
    this.schedulerTimer = window.setInterval(() => this.schedule(), 40);
  }

  public dispose(): void {
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.isPlaying = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private schedule(): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    const lookAhead = 0.16;
    const now = this.ctx.currentTime;
    const track = HOLIDAY_TRACKS[this.trackIndex];
    const secPerBeat = 60 / track.bpm;

    // Schedule Melody (Celesta / Music-Box Bell)
    while (this.nextMelTime < now + lookAhead) {
      const [note, beats] = track.melody[this.melIdx];
      if (note > 0) {
        this.playCelesta(note, this.nextMelTime, beats * secPerBeat, 0.25);
        // Subtle glistening octave chime at high speed/combo
        if (this.intensity > 0.35 && beats >= 1) {
          this.playCelesta(note + 12, this.nextMelTime + 0.01, beats * secPerBeat * 0.65, 0.065 * this.intensity);
        }
      }
      this.nextMelTime += beats * secPerBeat;
      this.melIdx = (this.melIdx + 1) % track.melody.length;
    }

    // Schedule Warm Pad Chords
    while (this.nextChordTime < now + lookAhead) {
      const [notes, beats] = track.chords[this.chordIdx];
      this.playPadChord(notes, this.nextChordTime, beats * secPerBeat, 0.055);
      this.nextChordTime += beats * secPerBeat;
      this.chordIdx = (this.chordIdx + 1) % track.chords.length;
    }

    // Schedule Plucked Bass
    while (this.nextBassTime < now + lookAhead) {
      const [note, beats] = track.bass[this.bassIdx];
      if (note > 0) {
        this.playBass(note, this.nextBassTime, beats * secPerBeat * 0.72, 0.19);
      }
      this.nextBassTime += beats * secPerBeat;
      this.bassIdx = (this.bassIdx + 1) % track.bass.length;
    }

    // Schedule Sleigh Bell Shakers
    const subdiv = this.intensity > 0.45 ? 0.5 : 1;
    while (this.nextPercTime < now + lookAhead) {
      const isStrong = Math.abs(this.percBeat % 1) < 0.01;
      const isDownbeat = Math.abs(this.percBeat % track.beatsPerBar) < 0.01;
      this.playSleighShaker(
        this.nextPercTime,
        isDownbeat ? 0.11 : isStrong ? 0.075 : 0.042
      );
      this.nextPercTime += subdiv * secPerBeat;
      this.percBeat += subdiv;
    }
  }

  private playCelesta(midi: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const freq = NOTE_FREQ(midi);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);

    const osc3 = this.ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3.0, time);

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(vol, time + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.28, dur * 1.15));

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(vol * 0.24, time + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(0.22, dur * 0.6));

    const g3 = this.ctx.createGain();
    g3.gain.setValueAtTime(0.0001, time);
    g3.gain.linearRampToValueAtTime(vol * 0.08, time + 0.004);
    g3.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(this.musicGain);
    g2.connect(this.musicGain);
    g3.connect(this.musicGain);

    const stopAt = time + Math.max(0.35, dur * 1.25);
    osc1.start(time);
    osc2.start(time);
    osc3.start(time);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  private playPadChord(notes: number[], time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    for (const midi of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(NOTE_FREQ(midi), time);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol, time + 0.18);
      g.gain.setValueAtTime(vol * 0.85, time + Math.max(0.22, dur - 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.08);

      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + dur + 0.12);
    }
  }

  private playBass(midi: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(NOTE_FREQ(midi), time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.2, dur));

    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private playSleighShaker(time: number, vol: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(7200 + Math.random() * 1400, time);
    hp.Q.setValueAtTime(2.6, time);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);

    src.connect(hp);
    hp.connect(g);
    g.connect(this.musicGain);
    src.start(time, Math.random() * 0.5, 0.09);

    // Subtle metallic jingle glint
    if (vol > 0.06) {
      const bell = this.ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(5200 + Math.random() * 900, time);
      const bg = this.ctx.createGain();
      bg.gain.setValueAtTime(0.0001, time);
      bg.gain.linearRampToValueAtTime(vol * 0.14, time + 0.003);
      bg.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
      bell.connect(bg);
      bg.connect(this.musicGain);
      bell.start(time);
      bell.stop(time + 0.06);
    }
  }

  // --- Foley & Game SFX ---

  public playFootstep(speedRatio: number): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.sfxMuted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100 + Math.random() * 500 + speedRatio * 250, now);
    bp.Q.setValueAtTime(1.1, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now, Math.random() * 0.8, 0.08);
  }

  public playJump(isDouble: boolean): void {
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = isDouble ? 'triangle' : 'sine';
    const base = isDouble ? 360 : 210;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.15, now + 0.14);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);

    if (isDouble) {
      const chime = this.ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(1174, now + 0.02);
      chime.frequency.exponentialRampToValueAtTime(1760, now + 0.16);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.0001, now + 0.02);
      cg.gain.linearRampToValueAtTime(0.11, now + 0.03);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      chime.connect(cg);
      cg.connect(this.sfxGain);
      chime.start(now + 0.02);
      chime.stop(now + 0.24);
    }
  }

  public playFlap(): void {
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;
    const now = this.ctx.currentTime;

    // Gentle upward magic whoosh pop
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240 + Math.random() * 28, now);
    osc.frequency.exponentialRampToValueAtTime(520 + Math.random() * 35, now + 0.11);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.17, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);

    // Subtle soft sleigh-dust sparkle
    const spark = this.ctx.createOscillator();
    spark.type = 'triangle';
    spark.frequency.setValueAtTime(1046, now + 0.01);
    spark.frequency.exponentialRampToValueAtTime(1568, now + 0.09);
    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.0001, now + 0.01);
    sg.gain.linearRampToValueAtTime(0.045, now + 0.02);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    spark.connect(sg);
    sg.connect(this.sfxGain);
    spark.start(now + 0.01);
    spark.stop(now + 0.11);
  }

  public playLand(heavy: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.sfxMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 120 : 95, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + (heavy ? 0.14 : 0.08));
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(heavy ? 0.26 : 0.14, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(heavy ? 1900 : 1200, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(heavy ? 0.2 : 0.09, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now, Math.random() * 0.4, 0.13);
  }

  public playSlide(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.sfxMuted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(850, now + 0.24);
    bp.Q.setValueAtTime(1.4, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now, Math.random() * 0.4, 0.3);
  }

  public playBellPickup(combo: number): void {
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;
    const now = this.ctx.currentTime;
    const midi = BELL_SCALE[Math.min(combo, BELL_SCALE.length - 1)];
    const freq = NOTE_FREQ(midi);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.01, now);

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.22, now + 0.005);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(0.1, now + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(this.sfxGain);
    g2.connect(this.sfxGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.36);
    osc2.stop(now + 0.22);
  }

  public playGiftPickup(): void {
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;
    const now = this.ctx.currentTime;
    [72, 76, 79, 84].forEach((m, i) => {
      const t = now + i * 0.045;
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(NOTE_FREQ(m), t);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playPowerUp(): void {
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;
    const now = this.ctx.currentTime;
    [60, 64, 67, 72, 76, 79].forEach((m, i) => {
      const t = now + i * 0.04;
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(NOTE_FREQ(m), t);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playDashStart(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.sfxMuted) return;
    const now = this.ctx.currentTime;

    // Bright sleigh-whoosh shimmer
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(2800, now + 0.18);
    bp.frequency.exponentialRampToValueAtTime(600, now + 0.42);
    bp.Q.setValueAtTime(1.8, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.28, now + 0.06);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now, 0, 0.52);

    // Heroic chord sting
    [60, 67, 72, 76].forEach((m) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      const lp = this.ctx!.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1800, now);
      osc.frequency.setValueAtTime(NOTE_FREQ(m), now);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.065, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.5);
    });
  }

  public playSmash(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.sfxMuted) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.32, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1500, now);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.24, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now, Math.random() * 0.4, 0.24);
  }

  public playShieldBreak(): void {
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;
    const now = this.ctx.currentTime;
    [1397, 1760, 2093, 2637].forEach((freq, i) => {
      const t = now + i * 0.025;
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.24);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playGameOver(): void {
    if (!this.ctx || !this.sfxGain || this.sfxMuted) return;
    const now = this.ctx.currentTime;

    // Heavy impact thump
    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(34, now + 0.35);
    const tg = this.ctx.createGain();
    tg.gain.setValueAtTime(0.38, now);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    thump.connect(tg);
    tg.connect(this.sfxGain);
    thump.start(now);
    thump.stop(now + 0.4);

    // Gentle descending music-box cadence
    [72, 67, 64, 60].forEach((m, i) => {
      const t = now + 0.14 + i * 0.11;
      const osc = this.ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(NOTE_FREQ(m), t);
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }
}
