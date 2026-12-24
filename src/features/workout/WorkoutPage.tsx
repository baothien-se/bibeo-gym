import { useMemo } from 'react';
import { Dumbbell, Play, Plus, Sparkles } from 'lucide-react';
import { getIsoWeekKey, getMondayDayIndex } from '../../domain/calculations';
import { calculateMuscleRecovery, suggestWorkoutForToday } from '../../domain/recoveryEngine';
import {
  DAY_FULL_LABELS_VI,
  type ActiveWorkout,
  type Exercise,
  type Routine,
  type RoutineExercise,
  type WeightUnit,
  type WeeklySchedule,
  type Workout,
} from '../../domain/types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ActiveWorkoutView } from './ActiveWorkoutView';

interface WorkoutPageProps {
  activeWorkout: ActiveWorkout | null;
  exercises: Exercise[];
  routines: Routine[];
  schedule: WeeklySchedule;
  workoutsHistory: Workout[];
  unit: WeightUnit;
  soundEnabled: boolean;
  wakeLockPreferred: boolean;
  restRemainingSeconds: number;
  restTotalSeconds: number;
  onStartWorkout: (title: string, routineId: string | null, items: RoutineExercise[]) => void;
  onUpdateActive: (next: ActiveWorkout) => void;
  onFinishWorkout: (finalWorkout: ActiveWorkout) => void;
  onDiscardWorkout: () => void;
  onStartRestTimer: (seconds: number) => void;
  onAdjustRestTimer: (delta: number) => void;
  onSkipRestTimer: () => void;
  onToggleSound: () => void;
  onOpenPlatesWithWeight: (weightDisplay: number, onApply: (w: number) => void) => void;
  onPlaySetHit?: () => void;
  onPlayPrCrit?: () => void;
}

export function WorkoutPage({
  activeWorkout,
  exercises,
  routines,
  schedule,
  workoutsHistory,
  unit,
  soundEnabled,
  wakeLockPreferred,
  restRemainingSeconds,
  restTotalSeconds,
  onStartWorkout,
  onUpdateActive,
  onFinishWorkout,
  onDiscardWorkout,
  onStartRestTimer,
  onAdjustRestTimer,
  onSkipRestTimer,
  onToggleSound,
  onOpenPlatesWithWeight,
  onPlaySetHit,
  onPlayPrCrit,
}: WorkoutPageProps) {
  const now = useMemo(() => new Date(), []);
  const weekKey = getIsoWeekKey(now);
  const todayIdx = getMondayDayIndex(now);

  const exercisesById = useMemo(
    () => Object.fromEntries(exercises.filter((e) => !e.deletedAt).map((e) => [e.id, e])),
    [exercises]
  );

  const activeRoutines = useMemo(() => routines.filter((r) => !r.deletedAt), [routines]);
  const routinesById = useMemo(
    () => Object.fromEntries(activeRoutines.map((r) => [r.id, r])),
    [activeRoutines]
  );

  const recovery = useMemo(
    () => calculateMuscleRecovery(workoutsHistory, exercisesById, now),
    [workoutsHistory, exercisesById, now]
  );

  const recoverySuggestion = useMemo(
    () => suggestWorkoutForToday(recovery, workoutsHistory, exercises, now),
    [recovery, workoutsHistory, exercises, now]
  );

  if (activeWorkout) {
    return (
      <ActiveWorkoutView
        activeWorkout={activeWorkout}
        exercises={exercises}
        workoutsHistory={workoutsHistory}
        unit={unit}
        soundEnabled={soundEnabled}
        wakeLockPreferred={wakeLockPreferred}
        restRemainingSeconds={restRemainingSeconds}
        restTotalSeconds={restTotalSeconds}
        onUpdateActive={onUpdateActive}
        onFinishWorkout={onFinishWorkout}
        onDiscardWorkout={onDiscardWorkout}
        onStartRestTimer={onStartRestTimer}
        onAdjustRestTimer={onAdjustRestTimer}
        onSkipRestTimer={onSkipRestTimer}
        onToggleSound={onToggleSound}
        onOpenPlatesWithWeight={onOpenPlatesWithWeight}
        onPlaySetHit={onPlaySetHit}
        onPlayPrCrit={onPlayPrCrit}
      />
    );
  }

  const adaptedToday =
    schedule.adaptedWeekKey === weekKey && schedule.adaptedPlan
      ? schedule.adaptedPlan.days.find((d) => d.dayIndex === todayIdx)
      : null;

  const todayRoutineId = adaptedToday ? adaptedToday.sourceRoutineId : (schedule.days[todayIdx] ?? null);
  const todayRoutine = todayRoutineId ? routinesById[todayRoutineId] : null;
  const todayItems = adaptedToday ? adaptedToday.exercises : (todayRoutine?.exercises ?? []);
  const todayTitle = adaptedToday ? adaptedToday.label : (todayRoutine?.name ?? 'Ngày nghỉ');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">Bắt đầu Buổi tập</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chọn buổi theo lịch hôm nay, theo độ hồi phục cơ hoặc tạo buổi tập tự do
          </p>
        </div>
        <Button onClick={() => onStartWorkout('Buổi tập tự do', null, [])}>
          <Plus className="h-4 w-4" />
          Buổi tập trống
        </Button>
      </div>

      {/* Quick Launch Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="flex flex-col justify-between space-y-3 border-emerald-500/30">
          <div>
            <Badge tone="emerald">Theo lịch {DAY_FULL_LABELS_VI[todayIdx]}</Badge>
            <h2 className="mt-2 text-lg font-extrabold">{todayTitle}</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {todayItems.length > 0
                ? `${todayItems.length} bài tập • ${todayItems.reduce((s, e) => s + e.targetSets, 0)} working sets`
                : 'Hôm nay là ngày nghỉ trên lịch tuần của bạn.'}
            </p>
          </div>
          {todayItems.length > 0 && (
            <Button onClick={() => onStartWorkout(todayTitle, todayRoutineId, todayItems)}>
              <Play className="h-4 w-4 fill-current" />
              Bắt đầu buổi hôm nay
            </Button>
          )}
        </Card>

        <Card className="flex flex-col justify-between space-y-3">
          <div>
            <Badge tone="sky">
              <Sparkles className="h-3 w-3" /> Theo độ hồi phục cơ
            </Badge>
            <h2 className="mt-2 text-lg font-extrabold">{recoverySuggestion.title}</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {recoverySuggestion.reasonVi}
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() =>
              onStartWorkout(
                recoverySuggestion.title,
                null,
                recoverySuggestion.exercises.map((e) => ({
                  exerciseId: e.exercise.id,
                  targetSets: e.targetSets,
                  repRangeMin: e.repRangeMin,
                  repRangeMax: e.repRangeMax,
                  restSeconds: e.restSeconds,
                }))
              )
            }
          >
            <Play className="h-4 w-4 fill-current" />
            Tập buổi gợi ý ({recoverySuggestion.exercises.length} bài)
          </Button>
        </Card>
      </div>

      {/* All Routines Grid */}
      <div className="space-y-3">
        <h2 className="text-base font-bold">Chọn từ Giáo án (Routines)</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {activeRoutines.map((r) => (
            <Card key={r.id} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold">{r.name}</h3>
                  <Dumbbell className="h-4 w-4 shrink-0 text-emerald-500" />
                </div>
                {r.description && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{r.description}</p>
                )}
                <div className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {r.exercises.slice(0, 4).map((re, idx) => (
                    <div key={`${re.exerciseId}-${idx}`} className="truncate">
                      • {exercisesById[re.exerciseId]?.nameVi ?? re.exerciseId} ({re.targetSets}×
                      {re.repRangeMin}–{re.repRangeMax})
                    </div>
                  ))}
                  {r.exercises.length > 4 && (
                    <div className="text-[11px] text-slate-400">
                      +{r.exercises.length - 4} bài khác...
                    </div>
                  )}
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => onStartWorkout(r.name, r.id, r.exercises)}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Bắt đầu giáo án này
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
