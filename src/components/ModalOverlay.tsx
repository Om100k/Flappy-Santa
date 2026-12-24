import { SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { HOLIDAY_TRACKS } from '../game/audio';
import type { HudSnapshot } from '../game/types';

interface ModalOverlayProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onOpenSettings: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onSelectTrack: (idx: number) => void;
}

export function ModalOverlay({
  hud,
  onResume,
  onRestart,
  onReturnTitle,
  onOpenSettings,
  onToggleMusic,
  onToggleSfx,
  onSelectTrack,
}: ModalOverlayProps) {
  const isPause = hud.phase === 'PAUSED';

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-[#040a14]/64 p-4">
      <div className="ornate-panel animate-fade-up w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-xl border border-amber-200/28 bg-[#081322]/94 p-6 sm:p-7">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[#fff6df]">
            {isPause ? 'Paused' : 'Run Complete'}
          </h2>
          {!isPause && hud.isNewBest && (
            <span className="text-xs font-semibold text-amber-300">New Best</span>
          )}
        </div>

        {/* Stat breakdown */}
        <div className="mt-5 grid grid-cols-3 gap-4 border-y border-amber-200/15 py-4">
          <div>
            <div className="text-xs text-amber-100/55">Score</div>
            <div className="mt-0.5 font-mono-nums text-xl font-semibold text-[#fff6df]">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-amber-100/55">Best</div>
            <div className="mt-0.5 font-mono-nums text-xl font-semibold text-amber-300">
              {hud.bestScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-amber-100/55">Distance</div>
            <div className="mt-0.5 font-mono-nums text-xl font-semibold text-[#fff6df]">
              {hud.distance} m
            </div>
          </div>
          <div>
            <div className="text-xs text-amber-100/55">Bells</div>
            <div className="mt-0.5 font-mono-nums text-base font-medium text-amber-100/90">
              {hud.bells}
            </div>
          </div>
          <div>
            <div className="text-xs text-amber-100/55">Gifts</div>
            <div className="mt-0.5 font-mono-nums text-base font-medium text-amber-100/90">
              {hud.gifts}
            </div>
          </div>
          <div>
            <div className="text-xs text-amber-100/55">Max Combo</div>
            <div className="mt-0.5 font-mono-nums text-base font-medium text-amber-100/90">
              ×{Math.max(1, hud.maxCombo)}
            </div>
          </div>
        </div>

        {/* Audio & Display options */}
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-amber-100/65">Holiday Track</span>
            <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
              {HOLIDAY_TRACKS.map((track, idx) => (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectTrack(idx)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    hud.trackIndex === idx
                      ? 'bg-amber-300 text-[#181006]'
                      : 'text-amber-100/70 hover:text-amber-50'
                  }`}
                >
                  {track.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onToggleMusic}
              className="touch-btn flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-amber-200/18 bg-white/5 px-2 text-xs font-medium text-amber-50/85 transition-colors hover:border-amber-200/35 whitespace-nowrap"
            >
              {hud.musicMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-amber-200/60" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-amber-300" />
              )}
              {hud.musicMuted ? 'Music Off' : 'Music'}
            </button>
            <button
              type="button"
              onClick={onToggleSfx}
              className="touch-btn flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-amber-200/18 bg-white/5 px-2 text-xs font-medium text-amber-50/85 transition-colors hover:border-amber-200/35 whitespace-nowrap"
            >
              {hud.sfxMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-amber-200/60" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-amber-300" />
              )}
              {hud.sfxMuted ? 'SFX Off' : 'SFX'}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="touch-btn flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-amber-200/18 bg-white/5 px-2 text-xs font-medium text-amber-50/85 transition-colors hover:border-amber-200/35 whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-300" />
              Display
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex items-center gap-3">
          {isPause ? (
            <button
              type="button"
              onClick={onResume}
              className="touch-btn flex min-h-[46px] flex-1 items-center justify-center rounded-lg bg-gradient-to-b from-[#f8d481] to-[#c9842b] px-5 py-2.5 text-sm font-semibold text-[#1a1005] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap"
            >
              Resume
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestart}
              className="touch-btn flex min-h-[46px] flex-1 items-center justify-center rounded-lg bg-gradient-to-b from-[#f8d481] to-[#c9842b] px-5 py-2.5 text-sm font-semibold text-[#1a1005] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap"
            >
              Play Again
            </button>
          )}

          {isPause && (
            <button
              type="button"
              onClick={onRestart}
              className="touch-btn flex min-h-[46px] items-center justify-center rounded-lg border border-amber-200/25 px-4 py-2.5 text-sm font-medium text-amber-50/90 transition-colors hover:border-amber-200/45 whitespace-nowrap"
            >
              Restart
            </button>
          )}

          <button
            type="button"
            onClick={onReturnTitle}
            className="touch-btn flex min-h-[46px] items-center justify-center rounded-lg border border-amber-200/18 px-4 py-2.5 text-sm font-medium text-amber-100/75 transition-colors hover:border-amber-200/35 hover:text-amber-50 whitespace-nowrap"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
}
