import type { MuscleRecoveryStatus } from '../../domain/recoveryEngine';
import { MUSCLE_LABELS_VI, type MuscleGroup } from '../../domain/types';

interface MuscleHeatmapSvgProps {
  recovery: Record<MuscleGroup, MuscleRecoveryStatus>;
  selectedMuscle?: MuscleGroup | null;
  onSelectMuscle?: (muscle: MuscleGroup) => void;
}

function getMuscleFill(status: MuscleRecoveryStatus): string {
  if (status.status === 'fatigued') return '#EF4444';
  if (status.status === 'recovering') return '#F59E0B';
  return '#10B981';
}

export function MuscleHeatmapSvg({
  recovery,
  selectedMuscle,
  onSelectMuscle,
}: MuscleHeatmapSvgProps) {
  const partProps = (muscle: MuscleGroup) => {
    const info = recovery[muscle];
    const isSelected = selectedMuscle === muscle;
    return {
      fill: getMuscleFill(info),
      fillOpacity: isSelected ? 1 : 0.78,
      stroke: isSelected ? '#FFFFFF' : '#0B0F17',
      strokeWidth: isSelected ? 2.4 : 1.2,
      className: 'cursor-pointer transition-all hover:brightness-115',
      onClick: () => onSelectMuscle?.(muscle),
      role: 'button' as const,
      'aria-label': `${MUSCLE_LABELS_VI[muscle]}: ${info.readiness}% hồi phục`,
    };
  };

  return (
    <div className="grid grid-cols-2 gap-3">
      {/* FRONT VIEW */}
      <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/80 p-3 dark:border-[#232D3F] dark:bg-[#0B0F17]">
        <span className="mb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
          Mặt trước
        </span>
        <svg viewBox="0 0 180 310" className="h-56 w-auto sm:h-64">
          {/* Head & Neck silhouette */}
          <circle cx="90" cy="26" r="16" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="82" y="40" width="16" height="12" rx="4" className="fill-slate-300 dark:fill-slate-700" />

          {/* Shoulders (Delts) */}
          <ellipse cx="52" cy="68" rx="15" ry="13" {...partProps('shoulders')} />
          <ellipse cx="128" cy="68" rx="15" ry="13" {...partProps('shoulders')} />

          {/* Chest (Pecs) */}
          <path d="M62 58 Q90 54 118 58 L115 92 Q90 98 65 92 Z" {...partProps('chest')} />

          {/* Biceps */}
          <rect x="37" y="81" width="17" height="38" rx="8" {...partProps('biceps')} />
          <rect x="126" y="81" width="17" height="38" rx="8" {...partProps('biceps')} />

          {/* Forearms neutral */}
          <rect x="34" y="121" width="14" height="38" rx="6" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="132" y="121" width="14" height="38" rx="6" className="fill-slate-300 dark:fill-slate-700" />

          {/* Core (Abs + Obliques) */}
          <rect x="68" y="96" width="44" height="58" rx="10" {...partProps('core')} />

          {/* Quads */}
          <path d="M64 158 L87 158 L84 226 L62 222 Z" {...partProps('quads')} />
          <path d="M93 158 L116 158 L118 222 L96 226 Z" {...partProps('quads')} />

          {/* Calves (front tib/calf edge) */}
          <path d="M64 232 L82 232 L78 286 L66 286 Z" {...partProps('calves')} />
          <path d="M98 232 L116 232 L114 286 L102 286 Z" {...partProps('calves')} />

          {/* Feet */}
          <ellipse cx="71" cy="296" rx="10" ry="5" className="fill-slate-300 dark:fill-slate-700" />
          <ellipse cx="109" cy="296" rx="10" ry="5" className="fill-slate-300 dark:fill-slate-700" />
        </svg>
      </div>

      {/* BACK VIEW */}
      <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/80 p-3 dark:border-[#232D3F] dark:bg-[#0B0F17]">
        <span className="mb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
          Mặt sau
        </span>
        <svg viewBox="0 0 180 310" className="h-56 w-auto sm:h-64">
          {/* Head & Neck */}
          <circle cx="90" cy="26" r="16" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="82" y="40" width="16" height="12" rx="4" className="fill-slate-300 dark:fill-slate-700" />

          {/* Rear Delts / Shoulders */}
          <ellipse cx="52" cy="68" rx="15" ry="13" {...partProps('shoulders')} />
          <ellipse cx="128" cy="68" rx="15" ry="13" {...partProps('shoulders')} />

          {/* Back (Traps + Lats + Mid-back) */}
          <path d="M60 54 L120 54 L112 146 L68 146 Z" {...partProps('back')} />

          {/* Triceps */}
          <rect x="37" y="81" width="17" height="38" rx="8" {...partProps('triceps')} />
          <rect x="126" y="81" width="17" height="38" rx="8" {...partProps('triceps')} />

          {/* Forearms */}
          <rect x="34" y="121" width="14" height="38" rx="6" className="fill-slate-300 dark:fill-slate-700" />
          <rect x="132" y="121" width="14" height="38" rx="6" className="fill-slate-300 dark:fill-slate-700" />

          {/* Glutes */}
          <ellipse cx="76" cy="166" rx="17" ry="18" {...partProps('glutes')} />
          <ellipse cx="104" cy="166" rx="17" ry="18" {...partProps('glutes')} />

          {/* Hamstrings */}
          <path d="M62 184 L86 184 L83 228 L64 228 Z" {...partProps('hamstrings')} />
          <path d="M94 184 L118 184 L116 228 L97 228 Z" {...partProps('hamstrings')} />

          {/* Calves */}
          <path d="M63 234 L83 234 L79 286 L66 286 Z" {...partProps('calves')} />
          <path d="M97 234 L117 234 L114 286 L101 286 Z" {...partProps('calves')} />

          {/* Feet */}
          <ellipse cx="72" cy="296" rx="10" ry="5" className="fill-slate-300 dark:fill-slate-700" />
          <ellipse cx="108" cy="296" rx="10" ry="5" className="fill-slate-300 dark:fill-slate-700" />
        </svg>
      </div>
    </div>
  );
}
