import { Volume2, VolumeX, Music, SlidersHorizontal } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface TitleOverlayProps {
  hud: HudSnapshot;
  onStart: () => void;
  onToggleMusic: () => void;
  onNextTrack: () => void;
  onOpenSettings: () => void;
}

export function TitleOverlay({
  hud,
  onStart,
  onToggleMusic,
  onNextTrack,
  onOpenSettings,
}: TitleOverlayProps) {
  return (
    <div className="safe-area-title pointer-events-none absolute inset-0 flex flex-col justify-between sm:p-10 md:p-14">
      {/* Top quiet utility bar */}
      <div className="flex items-start justify-end gap-2">
        <button
          type="button"
          onClick={onNextTrack}
          className="pointer-events-auto flex min-h-[38px] items-center gap-2 rounded-lg border border-amber-200/22 bg-[#081322]/72 px-3 py-1.5 text-xs font-medium text-amber-50/90 transition-colors hover:border-amber-200/45 hover:bg-[#0d1d33]/90 focus-visible:outline-2 focus-visible:outline-amber-300"
          title="Switch holiday melody"
        >
          <Music className="h-3.5 w-3.5 text-amber-300" />
          <span className="whitespace-nowrap">{hud.trackName}</span>
        </button>
        <button
          type="button"
          onClick={onToggleMusic}
          aria-label={hud.musicMuted ? 'Unmute music' : 'Mute music'}
          className="pointer-events-auto flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-amber-200/22 bg-[#081322]/72 text-amber-50/90 transition-colors hover:border-amber-200/45 hover:bg-[#0d1d33]/90 focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          {hud.musicMuted ? (
            <VolumeX className="h-4 w-4 text-amber-200/60" />
          ) : (
            <Volume2 className="h-4 w-4 text-amber-300" />
          )}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Display options"
          title="Display options"
          className="pointer-events-auto flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-amber-200/22 bg-[#081322]/72 text-amber-50/90 transition-colors hover:border-amber-200/45 hover:bg-[#0d1d33]/90 focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <SlidersHorizontal className="h-4 w-4 text-amber-300" />
        </button>
      </div>

      {/* Title crest positioned in calm negative sky space */}
      <div className="my-auto max-w-xl animate-fade-up pb-10 sm:pb-16">
        <div className="title-emblem-float">
          <svg
            viewBox="0 0 460 128"
            className="w-[268px] sm:w-[390px] md:w-[450px] drop-shadow-[0_6px_24px_rgba(0,0,0,0.68)]"
            role="img"
            aria-label="Sleighlight"
          >
            <defs>
              <linearGradient id="crestGold" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fff8e4" />
                <stop offset="52%" stopColor="#f7d384" />
                <stop offset="100%" stopColor="#c78b36" />
              </linearGradient>
              <linearGradient id="starGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#ffd370" />
              </linearGradient>
            </defs>

            <line x1="2" y1="22" x2="54" y2="22" stroke="url(#crestGold)" strokeWidth="1.2" opacity="0.7" />
            <path
              d="M72 6 L75.2 18.8 L88 22 L75.2 25.2 L72 38 L68.8 25.2 L56 22 L68.8 18.8 Z"
              fill="url(#starGlow)"
            />
            <line x1="90" y1="22" x2="210" y2="22" stroke="url(#crestGold)" strokeWidth="1.2" opacity="0.7" />

            <text
              x="0"
              y="98"
              fill="url(#crestGold)"
              style={{
                fontFamily: '"Fraunces", Georgia, serif',
                fontWeight: 600,
                fontSize: '76px',
                letterSpacing: '-0.02em',
              }}
            >
              Sleighlight
            </text>

            <line x1="2" y1="114" x2="290" y2="114" stroke="url(#crestGold)" strokeWidth="1.1" opacity="0.48" />
            <circle cx="300" cy="114" r="2.4" fill="#f7d384" opacity="0.85" />
          </svg>
        </div>

        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-amber-50/82 sm:text-base">
          Tap to keep Santa aloft through moonlit gift towers and candy-cane skies beneath the aurora.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-5 sm:gap-6">
          <button
            type="button"
            onClick={onStart}
            className="touch-btn pointer-events-auto flex min-h-[48px] items-center justify-center rounded-lg bg-gradient-to-b from-[#f8d481] to-[#c9842b] px-9 py-3 text-sm font-semibold tracking-wide text-[#1a1005] shadow-[0_10px_32px_rgba(207,140,50,0.38)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 whitespace-nowrap"
          >
            Play
          </button>

          {hud.bestScore > 0 && (
            <div className="flex items-baseline gap-2 text-amber-100/80">
              <span className="text-xs font-medium text-amber-100/55">Best</span>
              <span className="font-mono-nums text-lg font-semibold text-amber-200">
                {hud.bestScore.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Flat control hint line adapted for mobile vs desktop */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-amber-50/65">
        <span className="hidden sm:inline">Space / Click Flap · Down Dive · Shift Dash · Esc Pause</span>
        <span className="sm:hidden">Tap Anywhere to Flap · Hold Dive to Drop</span>
        <span>{hud.biomeName}</span>
      </div>
    </div>
  );
}
