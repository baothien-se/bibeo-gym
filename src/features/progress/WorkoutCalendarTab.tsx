import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2, Trophy } from 'lucide-react';
import { formatDuration, formatWeight, toDateKey } from '../../domain/calculations';
import { DAY_LABELS_VI, type Exercise, type WeightUnit, type Workout } from '../../domain/types';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

interface WorkoutCalendarTabProps {
  workouts: Workout[];
  exercises: Exercise[];
  unit: WeightUnit;
  onDeleteWorkout: (id: string) => void;
}

export function WorkoutCalendarTab({
  workouts,
  exercises,
  unit,
  onDeleteWorkout,
}: WorkoutCalendarTabProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);

  const exercisesById = useMemo(
    () => Object.fromEntries(exercises.map((e) => [e.id, e])),
    [exercises]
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
          <h3 className="text-sm font-extrabold">
            Tháng {viewMonth + 1} / {viewYear}
          </h3>
          <Button size="sm" variant="secondary" onClick={() => shiftMonth(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-slate-500">
          {DAY_LABELS_VI.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} />;
            const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayWorkouts = workoutsByDate.get(dateKey) ?? [];
            const hasPr = dayWorkouts.some((w) => w.prCount > 0);
            const isToday = dateKey === toDateKey(now);

            return (
              <button
                key={dateKey}
                type="button"
                disabled={dayWorkouts.length === 0}
                onClick={() => dayWorkouts[0] && setSelectedWorkout(dayWorkouts[0])}
                className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border text-xs font-bold transition ${
                  dayWorkouts.length > 0
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300 cursor-pointer'
                    : isToday
                      ? 'border-sky-500/60 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                      : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-[#232D3F] dark:bg-[#0B0F17]'
                }`}
              >
                <span>{day}</span>
                {hasPr && <Trophy className="mt-0.5 h-3 w-3 text-amber-400" />}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Recent Workouts List */}
      <Card className="space-y-3 lg:col-span-5">
        <h3 className="text-sm font-bold">Lịch sử buổi tập gần đây ({validWorkouts.length})</h3>
        {validWorkouts.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            Bạn chưa lưu buổi tập nào. Hoàn thành buổi tập đầu tiên để xem lịch sử tại đây!
          </p>
        ) : (
          <div className="max-h-[420px] space-y-2 overflow-y-auto">
            {validWorkouts.slice(0, 20).map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedWorkout(w)}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-emerald-500 dark:border-[#232D3F] dark:bg-[#0B0F17] cursor-pointer"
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

      {/* Detail Modal */}
      <Modal
        open={selectedWorkout !== null}
        onClose={() => setSelectedWorkout(null)}
        title={selectedWorkout?.name ?? ''}
        subtitle={
          selectedWorkout
            ? `${new Date(selectedWorkout.completedAt).toLocaleString('vi-VN')} • ${formatWeight(selectedWorkout.totalVolumeKg, unit)}`
            : undefined
        }
      >
        {selectedWorkout && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              {selectedWorkout.exercises.map((we) => (
                <div
                  key={we.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#232D3F] dark:bg-[#0B0F17]"
                >
                  <div className="text-sm font-bold">
                    {exercisesById[we.exerciseId]?.nameVi ?? we.exerciseId}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                    {we.sets
                      .filter((s) => s.completed)
                      .map((s, idx) => (
                        <span
                          key={s.id}
                          className={`rounded-lg px-2 py-1 font-semibold ${
                            s.isPr
                              ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                              : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          #{idx + 1} ({s.type}): {formatWeight(s.weightKg, unit)} × {s.reps}
                          {s.isPr ? ' 🏆' : ''}
                        </span>
                      ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between pt-2">
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  onDeleteWorkout(selectedWorkout.id);
                  setSelectedWorkout(null);
                }}
              >
                <Trash2 className="h-4 w-4" /> Xóa buổi này
              </Button>
              <Button variant="secondary" onClick={() => setSelectedWorkout(null)}>
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
