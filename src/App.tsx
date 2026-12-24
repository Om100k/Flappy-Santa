import { useEffect, useRef, useState } from 'react';
import { SleighlightEngine } from './game/engine';
import { DEFAULT_DISPLAY_SETTINGS, type HudSnapshot } from './game/types';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHud } from './components/GameHud';
import { ModalOverlay } from './components/ModalOverlay';
import { SettingsModal } from './components/SettingsModal';

const INITIAL_HUD: HudSnapshot = {
  phase: 'TITLE',
  score: 0,
  bestScore: 0,
  isNewBest: false,
  distance: 0,
  bells: 0,
  gifts: 0,
  combo: 0,
  maxCombo: 0,
  speedMultiplier: 1,
  biomeName: 'Midnight Alpine',
  dashCharge: 35,
  dashActive: false,
  shieldActive: false,
  magnetRatio: 0,
  dashRatio: 0,
  musicMuted: false,
  sfxMuted: false,
  trackIndex: 0,
  trackName: 'Jingle Bells',
  fps: 60,
  isMobileLayout: false,
  settings: DEFAULT_DISPLAY_SETTINGS,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SleighlightEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new SleighlightEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [settingsOpen]);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#060d18]">
      {/* Isolated full-viewport game canvas */}
      <canvas ref={canvasRef} className="block h-full w-full touch-none" />

      {hud.phase === 'TITLE' && (
        <TitleOverlay
          hud={hud}
          onStart={() => {
            setSettingsOpen(false);
            engineRef.current?.startGame();
          }}
          onToggleMusic={() => engineRef.current?.toggleMusicMute()}
          onNextTrack={() => engineRef.current?.nextTrack()}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {hud.phase === 'PLAYING' && (
        <GameHud
          hud={hud}
          onPause={() => engineRef.current?.togglePause()}
          onToggleMusic={() => engineRef.current?.toggleMusicMute()}
          onNextTrack={() => engineRef.current?.nextTrack()}
          onTriggerDash={() => engineRef.current?.triggerDash()}
          onJumpDown={() => engineRef.current?.triggerJumpInput()}
          onJumpUp={() => engineRef.current?.releaseJumpInput()}
          onSlideDown={() => engineRef.current?.triggerSlideInput()}
          onSlideUp={() => engineRef.current?.releaseSlideInput()}
        />
      )}

      {(hud.phase === 'PAUSED' || hud.phase === 'GAME_OVER') && !settingsOpen && (
        <ModalOverlay
          hud={hud}
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.startGame()}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
          onOpenSettings={() => setSettingsOpen(true)}
          onToggleMusic={() => engineRef.current?.toggleMusicMute()}
          onToggleSfx={() => engineRef.current?.toggleSfxMute()}
          onSelectTrack={(idx) => engineRef.current?.setTrack(idx)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={hud.settings}
          onChange={(partial) => engineRef.current?.updateSettings(partial)}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </main>
  );
}
