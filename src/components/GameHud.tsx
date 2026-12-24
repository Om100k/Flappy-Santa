import {
  ArrowDown,
  ArrowUp,
  Magnet,
  Music,
  Pause,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onPause: () => void;
  onToggleMusic: () => void;
  onNextTrack: () => void;
  onTriggerDash: () => void;
  onJumpDown: () => void;
  onJumpUp: () => void;
  onSlideDown: () => void;
  onSlideUp: () => void;
}

export function GameHud({
  hud,
  onPause,
  onToggleMusic,
  onNextTrack,
  onTriggerDash,
  onJumpDown,
  onJumpUp,
  onSlideDown,
  onSlideUp,
}: GameHudProps) {
  const dashReady = hud.dashCharge >= 100 || hud.dashActive;
  const showTouchButtons =
    hud.settings.touchControls === 'ALWAYS' ||
    (hud.settings.touchControls === 'AUTO' && hud.isMobileLayout);

  return (
    <div className="safe-area-hud pointer-events-none absolute inset-0 flex flex-col justify-between sm:p-6">
      {/* Top perimeter HUD row (low-occlusion, zero backdrop-filter over canvas) */}
      <div className="flex items-start justify-between gap-3">
        {/* Left: Score, Distance, Combo */}
        <div className="flex flex-col">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono-nums text-2xl font-semibold tracking-tight text-[#fff8e6] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] sm:text-4xl">
              {hud.score.toLocaleString()}
            </span>
            {hud.combo >= 2 && (
              <span className="font-display text-base font-semibold text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] sm:text-lg">
                ×{hud.combo}
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-amber-100/80 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)] sm:gap-2 sm:text-xs">
            <span className="font-mono-nums">{hud.distance} m</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-nums">{hud.bells} bells</span>
            {hud.settings.showFps && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums text-amber-200/70">{hud.fps} fps</span>
              </>
            )}
          </div>
          {/* Compact Starlight bar on mobile */}
          <div className="mt-1.5 flex items-center gap-2 sm:hidden">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/18">
              <div
                className={`h-full origin-left rounded-full transition-transform duration-150 ${
                  hud.dashActive
                    ? 'bg-gradient-to-r from-amber-200 via-yellow-300 to-orange-400'
                    : dashReady
                      ? 'bg-amber-400'
                      : 'bg-amber-200/75'
                }`}
                style={{
                  transform: `scaleX(${hud.dashActive ? hud.dashRatio : hud.dashCharge / 100})`,
                }}
              />
            </div>
            {hud.shieldActive && <Shield className="h-3.5 w-3.5 text-sky-200 drop-shadow" />}
            {hud.magnetRatio > 0 && <Magnet className="h-3.5 w-3.5 text-rose-200 drop-shadow" />}
          </div>
        </div>

        {/* Center: Thin Starlight Dash charge gauge + active power-ups (desktop/tablet) */}
        <div className="hidden flex-col items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={onTriggerDash}
            disabled={!dashReady}
            className={`pointer-events-auto flex flex-col items-center gap-1.5 rounded-lg px-2 py-1 transition-opacity ${
              dashReady ? 'cursor-pointer opacity-100' : 'cursor-default opacity-85'
            }`}
            title="Activate Starlight Dash (Shift)"
          >
            <div className="h-1.5 w-40 overflow-hidden rounded-full bg-white/15 shadow-[inset_0_1px_2px_rgba(0,0,0,0.5)]">
              <div
                className={`h-full origin-left rounded-full transition-transform duration-150 ${
                  hud.dashActive
                    ? 'bg-gradient-to-r from-amber-200 via-yellow-300 to-orange-400'
                    : dashReady
                      ? 'bg-gradient-to-r from-amber-300 to-amber-500'
                      : 'bg-amber-200/75'
                }`}
                style={{
                  transform: `scaleX(${hud.dashActive ? hud.dashRatio : hud.dashCharge / 100})`,
                }}
              />
            </div>
            <span className="text-[11px] font-medium text-amber-100/82 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] whitespace-nowrap">
              {hud.dashActive
                ? 'Sleigh Dash Active'
                : dashReady
                  ? 'Dash Ready · Shift'
                  : `Starlight ${hud.dashCharge}%`}
            </span>
          </button>

          {(hud.shieldActive || hud.magnetRatio > 0) && (
            <div className="flex items-center gap-4 text-[11px] font-medium drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
              {hud.shieldActive && (
                <span className="flex items-center gap-1 text-sky-200">
                  <Shield className="h-3.5 w-3.5" /> Shield
                </span>
              )}
              {hud.magnetRatio > 0 && (
                <span className="flex items-center gap-1 text-rose-200">
                  <Magnet className="h-3.5 w-3.5" /> Magnet {Math.ceil(hud.magnetRatio * 8.5)}s
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right: Minimal audio & pause icon buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onNextTrack}
            aria-label="Next holiday track"
            title={`Track: ${hud.trackName}`}
            className="touch-btn pointer-events-auto flex h-10 items-center gap-1.5 rounded-lg border border-amber-200/20 bg-[#081322]/72 px-2.5 text-xs font-medium text-amber-50/90 transition-colors hover:border-amber-200/42 hover:bg-[#0e1f36]/90 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Music className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden md:inline whitespace-nowrap">{hud.trackName}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={hud.musicMuted ? 'Unmute music' : 'Mute music'}
            className="touch-btn pointer-events-auto flex h-10 w-10 items-center justify-center rounded-lg border border-amber-200/20 bg-[#081322]/72 text-amber-50/90 transition-colors hover:border-amber-200/42 hover:bg-[#0e1f36]/90 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            {hud.musicMuted ? (
              <VolumeX className="h-4 w-4 text-amber-200/55" />
            ) : (
              <Volume2 className="h-4 w-4 text-amber-300" />
            )}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="touch-btn pointer-events-auto flex h-10 w-10 items-center justify-center rounded-lg border border-amber-200/20 bg-[#081322]/72 text-amber-50/90 transition-colors hover:border-amber-200/42 hover:bg-[#0e1f36]/90 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom ergonomic mobile thumb controls (auto-shown on mobile/touch or when turned On) */}
      {showTouchButtons && (
        <div className="flex items-end justify-between gap-4 pb-1 sm:px-2 sm:pb-2">
          <button
            type="button"
            onTouchStart={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSlideDown();
            }}
            onPointerUp={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onSlideUp();
            }}
            onPointerLeave={onSlideUp}
            onPointerCancel={onSlideUp}
            aria-label="Dive"
            className="touch-btn pointer-events-auto flex h-[68px] w-[68px] flex-col items-center justify-center gap-0.5 rounded-full border border-amber-200/35 bg-[#081322]/74 text-amber-50/95 shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-transform duration-100 active:scale-95 active:border-amber-300/70 active:bg-amber-300/25"
          >
            <ArrowDown className="h-6 w-6 text-amber-200" />
            <span className="text-[10px] font-semibold tracking-wide text-amber-100/90">Dive</span>
          </button>

          <div className="flex items-end gap-3">
            {dashReady && (
              <button
                type="button"
                onTouchStart={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTriggerDash();
                }}
                aria-label="Activate Starlight Dash"
                className="touch-btn pointer-events-auto flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full bg-gradient-to-b from-[#f8d481] to-[#c9842b] text-[#1a1005] shadow-[0_8px_24px_rgba(207,140,50,0.55)] transition-transform duration-100 active:scale-95"
              >
                <Sparkles className="h-5 w-5" />
                <span className="text-[9px] font-bold tracking-wide">Dash</span>
              </button>
            )}
            <button
              type="button"
              onTouchStart={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onJumpDown();
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onJumpUp();
              }}
              onPointerLeave={onJumpUp}
              onPointerCancel={onJumpUp}
              aria-label="Flap"
              className="touch-btn pointer-events-auto flex h-[68px] w-[68px] flex-col items-center justify-center gap-0.5 rounded-full border border-amber-200/38 bg-[#081322]/74 text-amber-50/95 shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-transform duration-100 active:scale-95 active:border-amber-300/75 active:bg-amber-300/25"
            >
              <ArrowUp className="h-6 w-6 text-amber-200" />
              <span className="text-[10px] font-semibold tracking-wide text-amber-100/90">Flap</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
