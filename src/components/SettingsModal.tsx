import { X } from 'lucide-react';
import type {
  CameraViewMode,
  DisplaySettings,
  GraphicsQuality,
  SnowDensity,
  TouchControlsMode,
} from '../game/types';

interface SettingsModalProps {
  settings: DisplaySettings;
  onChange: (partial: Partial<DisplaySettings>) => void;
  onClose: () => void;
}

const QUALITY_OPTIONS: Array<{ value: GraphicsQuality; label: string }> = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'ULTRA', label: 'Ultra' },
];

const SNOW_OPTIONS: Array<{ value: SnowDensity; label: string }> = [
  { value: 'LIGHT', label: 'Light' },
  { value: 'CLASSIC', label: 'Classic' },
  { value: 'BLIZZARD', label: 'Heavy' },
];

const TOUCH_OPTIONS: Array<{ value: TouchControlsMode; label: string }> = [
  { value: 'AUTO', label: 'Auto' },
  { value: 'ALWAYS', label: 'On' },
  { value: 'HIDDEN', label: 'Off' },
];

const CAMERA_OPTIONS: Array<{ value: CameraViewMode; label: string }> = [
  { value: 'STANDARD', label: 'Standard' },
  { value: 'WIDE', label: 'Wide' },
];

function SegmentedRow<T extends string>({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onSelect: (val: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs font-medium text-amber-100/80">{label}</span>
      <div className="flex items-center gap-1 rounded-lg border border-amber-200/12 bg-white/[0.04] p-1">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onSelect(opt.value)}
            className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              value === opt.value
                ? 'bg-gradient-to-b from-[#f6cf78] to-[#cf8c32] text-[#1a1005]'
                : 'text-amber-100/70 hover:text-amber-50'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-xs font-medium text-amber-100/85">{label}</div>
        {description && <div className="text-[11px] text-amber-100/45">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
          checked ? 'bg-amber-400' : 'bg-white/15'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-[#fffaf0] shadow transition-transform duration-150 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsModal({ settings, onChange, onClose }: SettingsModalProps) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#040a14]/65 p-4">
      <div className="ornate-panel animate-fade-up w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-xl border border-amber-200/30 bg-[#081322]/96 p-6 sm:p-7">
        <div className="flex items-center justify-between border-b border-amber-200/15 pb-4">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-[#fff6df]">
            Display Options
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close display options"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-200/18 bg-white/5 text-amber-100/80 transition-colors hover:border-amber-200/40 hover:text-amber-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <SegmentedRow
            label="Graphics Quality"
            value={settings.quality}
            options={QUALITY_OPTIONS}
            onSelect={(quality) => onChange({ quality })}
          />
          <SegmentedRow
            label="Snowfall"
            value={settings.snowDensity}
            options={SNOW_OPTIONS}
            onSelect={(snowDensity) => onChange({ snowDensity })}
          />
          <SegmentedRow
            label="Camera View"
            value={settings.cameraView}
            options={CAMERA_OPTIONS}
            onSelect={(cameraView) => onChange({ cameraView })}
          />
          <SegmentedRow
            label="Touch Buttons"
            value={settings.touchControls}
            options={TOUCH_OPTIONS}
            onSelect={(touchControls) => onChange({ touchControls })}
          />
        </div>

        <div className="mt-5 space-y-3.5 border-t border-amber-200/15 pt-5">
          <ToggleRow
            label="Volumetric Lighting"
            description="Aurora curtains, moonbeams, and lamp halos"
            checked={settings.volumetricLighting}
            onToggle={() => onChange({ volumetricLighting: !settings.volumetricLighting })}
          />
          <ToggleRow
            label="Film Grain"
            description="Subtle cinematic night texture"
            checked={settings.filmGrain}
            onToggle={() => onChange({ filmGrain: !settings.filmGrain })}
          />
          <ToggleRow
            label="Screen Shake"
            description="Impact feedback on landings and smashes"
            checked={settings.screenShake}
            onToggle={() => onChange({ screenShake: !settings.screenShake })}
          />
          <ToggleRow
            label="Frame Rate Counter"
            description="Show live FPS readout in corner"
            checked={settings.showFps}
            onToggle={() => onChange({ showFps: !settings.showFps })}
          />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 flex min-h-[44px] w-full items-center justify-center rounded-lg bg-gradient-to-b from-[#f6cf78] to-[#cf8c32] px-5 py-2.5 text-sm font-semibold text-[#1a1005] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
        >
          Done
        </button>
      </div>
    </div>
  );
}
