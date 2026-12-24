import { Crosshair } from 'lucide-react';
import { MUSCLE_LABELS_VI, type Exercise } from '../../domain/types';

interface MuscleImpactBadgesProps {
  exercise: Pick<Exercise, 'primaryMuscle' | 'secondaryMuscles' | 'isCompound'>;
  compact?: boolean;
  onInspect3D?: () => void;
}

export function MuscleImpactBadges({
  exercise,
  compact = false,
  onInspect3D,
}: MuscleImpactBadgesProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-rose-500/45 bg-rose-500/15 font-bold text-rose-600 dark:text-rose-300 ${
          compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500 shadow-[0_0_6px_#F43F5E]" />
        CHÍNH: {MUSCLE_LABELS_VI[exercise.primaryMuscle]}
      </span>

      {exercise.secondaryMuscles.length > 0 ? (
        <span
          className={`inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/12 font-semibold text-cyan-700 dark:text-cyan-300 ${
            compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
          PHỤ: {exercise.secondaryMuscles.map((m) => MUSCLE_LABELS_VI[m]).join(', ')}
        </span>
      ) : (
        <span
          className={`inline-flex items-center rounded-md border border-slate-300/60 bg-slate-100 font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-400 ${
            compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
          }`}
        >
          Cô lập (không có cơ phụ)
        </span>
      )}

      {onInspect3D && (
        <button
          type="button"
          onClick={onInspect3D}
          className="inline-flex items-center gap-1 rounded-md border border-violet-500/45 bg-violet-500/15 px-2 py-0.5 text-[11px] font-bold text-violet-700 transition hover:bg-violet-500/25 dark:text-violet-300 cursor-pointer"
        >
          <Crosshair className="h-3 w-3" />
          Soi 3D
        </button>
      )}
    </div>
  );
}
