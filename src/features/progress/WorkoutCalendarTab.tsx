import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import {
  formatDuration,
  formatWeight,
  getIsoWeekKey,
  getMondayDayIndex,
  toDateKey,
} from '../../domain/calculations';
import {
  DAY_LABELS_VI,
  type Exercise,
  type Routine,
  type RoutineExercise,
  type WeightUnit,
  type WeeklySchedule,
  type Workout,
} from '../../domain/types';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { DayInspectorModal } from '../../components/shared/DayInspectorModal';

interface WorkoutCalendarTabProps {
  workouts: Workout[];
  exercises: Exercise[];
  routines: Routine[];
  schedule: WeeklySchedule;
  unit: WeightUnit;
  onDeleteWorkout: (id: string) => void;
  onStartDayWorkout: (title: string, routineId: string | null, items: RoutineExercise[]) => void;
}

export function WorkoutCalendarTab({
  workouts,
  exercises,
  routines,
  schedule,
  unit,
  onDeleteWorkout,
  onStartDayWorkout,
}: WorkoutCalendarTabProps) {
  const now = new Date();
  const todayKey = toDateKey(now);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [inspectedDate, setInspectedDate] = useState<Date | null>(null);

  const exercisesById = useMemo(
    () => Object.fromEntries(exercises.filter((e) => !e.deletedAt).map((e) => [e.id, e])),
    [exercises]
  );

  const routinesById = useMemo(
    () => Object.fromEntries(routines.filter((r) => !r.deletedAt).map((r) => [r.id, r])),
    [routines]
  );

  const validWorkouts = useMemo(
    () =>
      workouts
        .filter((w) => !w.deletedAt)
        .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()),
    [workouts]
  );

  const workoutsByDate = useMemo(() => {
    const map = new Map<string, Workout[]>();
    for (const w of validWorkouts) {
      const key = toDateKey(new Date(w.completedAt));
      map.set(key, [...(map.get(key) ?? []), w]);
    }
    return map;
  }, [validWorkouts]);

  const calendarCells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7; // Mon=0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = Array(startOffset).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <Card className="space-y-4 lg:col-span-7">
        <div className="flex items-center justify-between">
          <Button size="sm" variant="secondary" onClick={() => shiftMonth(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="text-center">
            <h3 className="font-display text-sm font-black uppercase">
              Tháng {viewMonth + 1} / {viewYear}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Chạm bất kỳ ngày trước hoặc ngày sau để xem bài tập & nhóm cơ
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => shiftMonth(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Đã hoàn thành
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> Có lịch sắp tới
          </span>
          <span className="flex items-center gap-1.5">
            <Trophy className="h-3 w-3 text-amber-400" /> Phá kỷ lục PR
          </span>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-slate-500">
          {DAY_LABELS_VI.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} />;
            const cellDate = new Date(viewYear, viewMonth, day, 12, 0, 0);
            const dateKey = toDateKey(cellDate);
            const dayWorkouts = workoutsByDate.get(dateKey) ?? [];
            const hasPr = dayWorkouts.some((w) => w.prCount > 0);
            const isToday = dateKey === todayKey;
            const isFuture = dateKey > todayKey;

            const dayIdx = getMondayDayIndex(cellDate);
            const wk = getIsoWeekKey(cellDate);
            const adaptedDay =
              schedule.adaptedWeekKey === wk && schedule.adaptedPlan
                ? schedule.adaptedPlan.days.find((d) => d.dayIndex === dayIdx)
                : null;
            const hasScheduledWorkout = adaptedDay
              ? adaptedDay.exercises.length > 0
              : Boolean(schedule.days[dayIdx]);

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setInspectedDate(cellDate)}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border text-xs font-bold transition hover:scale-[1.04] cursor-pointer ${
                  dayWorkouts.length > 0
                    ? 'border-emerald-500/55 bg-emerald-500/18 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'
                    : isToday
                      ? 'border-cyan-400 bg-cyan-500/18 text-cyan-700 ring-1 ring-cyan-400/40 dark:text-cyan-200'
                      : isFuture && hasScheduledWorkout
                        ? 'border-cyan-500/30 bg-cyan-500/8 text-slate-700 hover:border-cyan-400 dark:text-cyan-200'
                        : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-cyan-500/40 dark:border-slate-800 dark:bg-[#070C17]'
                }`}
              >
                <span>{day}</span>
                {hasPr ? (
                  <Trophy className="mt-0.5 h-3 w-3 text-amber-400" />
                ) : isFuture && hasScheduledWorkout ? (
                  <span className="mt-1 h-1.5 w-1.5 rounded-full bg-cyan-400" />
                ) : null}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Recent Workouts List */}
      <Card className="space-y-3 lg:col-span-5">
        <h3 className="font-display text-sm font-black uppercase">
          Nhật ký phó bản gần đây ({validWorkouts.length})
        </h3>
        {validWorkouts.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            Bạn chưa lưu buổi tập nào. Bạn vẫn có thể chạm vào bất kỳ ngày sắp tới trên lịch để xem trước bài tập!
          </p>
        ) : (
          <div className="max-h-[420px] space-y-2 overflow-y-auto">
            {validWorkouts.slice(0, 20).map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setInspectedDate(new Date(w.completedAt))}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-cyan-400 dark:border-cyan-500/15 dark:bg-[#070C17] cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">{w.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(w.completedAt).toLocaleDateString('vi-VN')} •{' '}
                    {formatDuration(w.durationSeconds)} • {formatWeight(w.totalVolumeKg, unit)}
                  </div>
                </div>
                {w.prCount > 0 && <Badge tone="amber">{w.prCount} PR</Badge>}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Full Past / Today / Future Day Inspector */}
      <DayInspectorModal
        open={inspectedDate !== null}
        onClose={() => setInspectedDate(null)}
        date={inspectedDate}
        schedule={schedule}
        routinesById={routinesById}
        exercisesById={exercisesById}
        workouts={validWorkouts}
        unit={unit}
        onStartDayWorkout={onStartDayWorkout}
        onDeleteWorkout={onDeleteWorkout}
      />
    </div>
  );
}
