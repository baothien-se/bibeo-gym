import { Timer, Plus, Minus, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { formatDuration } from '../../domain/calculations';
import { Button } from '../../components/ui/Button';

interface RestTimerBarProps {
  remainingSeconds: number;
  totalSeconds: number;
  soundEnabled: boolean;
  onAdjust: (deltaSec: number) => void;
  onStartPreset: (sec: number) => void;
  onSkip: () => void;
  onToggleSound: () => void;
}

const PRESETS = [60, 90, 120, 180];

export function RestTimerBar({
  remainingSeconds,
  totalSeconds,
  soundEnabled,
  onAdjust,
  onStartPreset,
  onSkip,
  onToggleSound,
}: RestTimerBarProps) {
  const active = remainingSeconds > 0;
  const pct = totalSeconds > 0 ? Math.min(100, Math.round((remainingSeconds / totalSeconds) * 100)) : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-[#232D3F] dark:bg-[#131A26]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              active
                ? remainingSeconds <= 3
                  ? 'animate-pulse bg-amber-500/20 text-amber-500'
                  : 'bg-emerald-500/15 text-emerald-500'
                : 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            <Timer className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
              Đồng hồ nghỉ giữa set
            </div>
            <div className="text-xl font-extrabold tabular-nums">
              {active ? formatDuration(remainingSeconds) : 'Sẵn sàng'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Tắt âm thanh bíp 3-2-1' : 'Bật âm thanh bíp 3-2-1'}
            title="Âm thanh đếm ngược 3-2-1"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-500" /> : <VolumeX className="h-4 w-4" />}
          </button>

          {active ? (
            <>
              <Button size="sm" variant="secondary" onClick={() => onAdjust(-15)}>
                <Minus className="h-3.5 w-3.5" /> 15s
              </Button>
              <Button size="sm" variant="secondary" onClick={() => onAdjust(15)}>
                <Plus className="h-3.5 w-3.5" /> 15s
              </Button>
              <Button size="sm" variant="danger" onClick={onSkip}>
                <SkipForward className="h-3.5 w-3.5" /> Bỏ qua
              </Button>
            </>
          ) : (
            PRESETS.map((p) => (
              <Button key={p} size="sm" variant="secondary" onClick={() => onStartPreset(p)}>
                {p}s
              </Button>
            ))
          )}
        </div>
      </div>

      {active && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              remainingSeconds <= 3 ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}
