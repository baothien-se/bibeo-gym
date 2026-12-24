import { Eye } from 'lucide-react';
import { MUSCLE_LABELS_VI, type Exercise } from '../../domain/types';

interface MuscleImpactBadgesProps {
  exercise: Pick<Exercise, 'primaryMuscle' | 'secondaryMuscles' | 'isCompound'>;
  compact?: boolean;
  onInspectMuscles?: () => void;
}

export function MuscleImpactBadges({
  exercise,
  compact = false,
  onInspectMuscles,
}: MuscleImpactBadgesProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/12 font-semibold text-rose-700 dark:text-rose-300 ${
          compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        Cơ chính: {MUSCLE_LABELS_VI[exercise.primaryMuscle]}
      </span>

      {exercise.secondaryMuscles.length > 0 ? (
        <span
          className={`inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 font-medium text-sky-700 dark:text-sky-300 ${
            compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
          Cơ phụ: {exercise.secondaryMuscles.map((m) => MUSCLE_LABELS_VI[m]).join(', ')}
        </span>
      ) : (
        <span
          className={`inline-flex items-center rounded-md border border-slate-300/60 bg-slate-100 font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-400 ${
            compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
          }`}
        >
          Cô lập (không có cơ phụ)
        </span>
      )}

      {onInspectMuscles && (
        <button
          type="button"
          onClick={onInspectMuscles}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
        >
          <Eye className="h-3 w-3" />
          Xem vùng cơ
        </button>
      )}
    </div>
  );
}
