import clsx from 'clsx';
import type { SpeedMultiplier } from '../engine/types';
import './SpeedControl.css';

const SPEED_OPTIONS: { label: string; value: SpeedMultiplier }[] = [
  { label: '0.5×', value: 0.5 },
  { label: '1×', value: 1 },
  { label: '2×', value: 2 },
  { label: 'instant', value: Infinity },
];

interface Props {
  speed: SpeedMultiplier;
  onChange: (speed: SpeedMultiplier) => void;
}

export function SpeedControl({ speed, onChange }: Props) {
  return (
    <div className="speed-control" role="group" aria-label="Playback speed">
      {SPEED_OPTIONS.map((opt) => (
        <button
          key={opt.label}
          type="button"
          className={clsx('speed-opt', speed === opt.value && 'is-active')}
          aria-pressed={speed === opt.value}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
