import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Eye,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { computeAdaptiveWeeklyPlan } from '../../domain/adaptiveScheduleEngine';
import {
  getIsoWeekKey,
  getMondayDayIndex,
  getWeekStartDate,
  toDateKey,
} from '../../domain/calculations';
import {
  DAY_FULL_LABELS_VI,
  DAY_LABELS_VI,
  MUSCLE_LABELS_VI,
  type AdaptedPlan,
  type Exercise,
  type MuscleGroup,
  type Routine,
  type RoutineExercise,
  type WeightUnit,
  type WeeklySchedule,
  type Workout,
} from '../../domain/types';
import type { MuscleRecoveryStatus } from '../../domain/recoveryEngine';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { DayInspectorModal } from '../../components/shared/DayInspectorModal';

interface AdaptiveScheduleCardProps {
  schedule: WeeklySchedule;
  routinesById: Record<string, Routine>;
  exercisesById: Record<string, Exercise>;
  allWorkouts: Workout[];
  workoutsInCurrentWeek: Workout[];
  unit: WeightUnit;
  recovery?: Record<MuscleGroup, MuscleRecoveryStatus>;
  streakShields: number;
  now?: Date;
  onStartDayWorkout: (title: string, routineId: string | null, exercises: RoutineExercise[]) => void;
  onApplyPlan: (plan: AdaptedPlan) => void;
  onRevertPlan: () => void;
  onUseStreakShield: (weekKey: string) => void;
  onDeleteWorkout?: (id: string) => void;
}

export function AdaptiveScheduleCard({
  schedule,
  routinesById,
  exercisesById,
  allWorkouts,
  workoutsInCurrentWeek,
  unit,
  recovery,
  streakShields,
  now = new Date(),
  onStartDayWorkout,
  onApplyPlan,
  onRevertPlan,
  onUseStreakShield,
  onDeleteWorkout,
}: AdaptiveScheduleCardProps) {
  const currentWeekKey = getIsoWeekKey(now);
  const todayIdx = getMondayDayIndex(now);
  const todayKey = toDateKey(now);

  // Allow navigating to past weeks (-N) and future weeks (+N)
  const [weekOffset, setWeekOffset] = useState(0);
  const [previewPlan, setPreviewPlan] = useState<AdaptedPlan | null>(null);
  const [inspectedDate, setInspectedDate] = useState<Date | null>(null);

  const viewedWeekStart = useMemo(() => {
    const start = getWeekStartDate(now);
    start.setDate(start.getDate() + weekOffset * 7);
    return start;
  }, [now, weekOffset]);

  const viewedWeekDates = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(viewedWeekStart);
        d.setDate(viewedWeekStart.getDate() + i);
        return d;
      }),
    [viewedWeekStart]
  );

  const viewedWeekKey = getIsoWeekKey(viewedWeekStart);

  const completedDateKeys = useMemo(() => {
    const set = new Set<string>();
    for (const w of allWorkouts) {
      if (!w.deletedAt) set.add(toDateKey(new Date(w.completedAt)));
    }
    return set;
  }, [allWorkouts]);

  const completedCurrentWeekDayIndices = useMemo(() => {
    const set = new Set<number>();
    for (const w of workoutsInCurrentWeek) {
      if (!w.deletedAt) set.add(getMondayDayIndex(new Date(w.completedAt)));
    }
    return Array.from(set);
  }, [workoutsInCurrentWeek]);

  const activeAdaptedPlan =
    schedule.adaptedWeekKey === viewedWeekKey && schedule.adaptedPlan ? schedule.adaptedPlan : null;

  const currentWeekAdaptedPlan =
    schedule.adaptedWeekKey === currentWeekKey && schedule.adaptedPlan
      ? schedule.adaptedPlan
      : null;

  // Auto-detect missed scheduled day earlier in CURRENT week
  const autoMissedDayIdx = useMemo(() => {
    if (currentWeekAdaptedPlan) return null;
    for (let d = todayIdx - 1; d >= 0; d--) {
      if (schedule.days[d] && !completedCurrentWeekDayIndices.includes(d)) {
        return d;
      }
    }
    return null;
  }, [currentWeekAdaptedPlan, completedCurrentWeekDayIndices, schedule.days, todayIdx]);

  const openRecalculateForDay = (missedIdx: number) => {
    const plan = computeAdaptiveWeeklyPlan({
      schedule,
      weekKey: currentWeekKey,
      missedDayIndex: missedIdx,
      completedDayIndices: completedCurrentWeekDayIndices,
      routinesById,
      exercisesById,
      recovery,
    });
    setPreviewPlan(plan);
  };

  const todayAdapted = currentWeekAdaptedPlan?.days.find((d) => d.dayIndex === todayIdx);
  const todayRoutineId = todayAdapted
    ? todayAdapted.sourceRoutineId
    : (schedule.days[todayIdx] ?? null);
  const todayRoutine = todayRoutineId ? routinesById[todayRoutineId] : null;
  const todayExercises = todayAdapted ? todayAdapted.exercises : (todayRoutine?.exercises ?? []);
  const todayTitle = todayAdapted
    ? todayAdapted.label
    : todayRoutine
      ? todayRoutine.name
      : 'Ngày nghỉ hồi phục';
  const todayCompleted = completedCurrentWeekDayIndices.includes(todayIdx);

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-sm font-black tracking-wide uppercase sm:text-base">
              Lịch Phó Bản Tuần ({viewedWeekKey})
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Chạm bất kỳ ngày nào (ngày trước, hôm nay hoặc ngày sau) để xem chi tiết bài tập & nhóm cơ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Week Switcher (Past / Current / Future Weeks) */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-cyan-500/25 dark:bg-[#070C17]">
            <button
              type="button"
              aria-label="Tuần trước"
              onClick={() => setWeekOffset((w) => w - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekOffset(0)}
              className="px-2 text-[11px] font-bold text-slate-700 dark:text-cyan-300 cursor-pointer"
            >
              {weekOffset === 0
                ? 'Tuần này'
                : weekOffset < 0
                  ? `${Math.abs(weekOffset)} tuần trước`
                  : `+${weekOffset} tuần sau`}
            </button>
            <button
              type="button"
              aria-label="Tuần sau"
              onClick={() => setWeekOffset((w) => w + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {currentWeekAdaptedPlan && (
            <Button variant="ghost" size="sm" onClick={onRevertPlan}>
              <RotateCcw className="h-3.5 w-3.5" />
              Về lịch gốc
            </Button>
          )}
          {todayExercises.length > 0 && !todayCompleted && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openRecalculateForDay(todayIdx)}
            >
              <Coffee className="h-3.5 w-3.5 text-amber-400" />
              Hôm nay bận / Nghỉ 1 ngày
            </Button>
          )}
        </div>
      </div>

      {/* Auto-detected missed day earlier this week */}
      {weekOffset === 0 && autoMissedDayIdx !== null && (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-500/40 bg-amber-500/12 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <strong>Phát hiện lỡ buổi {DAY_FULL_LABELS_VI[autoMissedDayIdx]}:</strong> Chưa tập{' '}
              <span className="font-semibold">
                {routinesById[schedule.days[autoMissedDayIdx] ?? '']?.name ?? 'buổi đã lên lịch'}
              </span>
              . Tính lại lịch tuần để bảo toàn tăng cơ ngay?
            </div>
          </div>
          <Button
            variant="amber"
            size="sm"
            className="shrink-0"
            onClick={() => openRecalculateForDay(autoMissedDayIdx)}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Tính lịch bù ngay
          </Button>
        </div>
      )}

      {/* Active adapted plan banner */}
      {activeAdaptedPlan && (
        <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="emerald">
              Lịch bù đang bật • Bảo toàn {activeAdaptedPlan.preservationScore}% tăng trưởng
            </Badge>
            <Badge tone="sky">
              {activeAdaptedPlan.coveredMusclesCount}/{activeAdaptedPlan.totalTargetMusclesCount}{' '}
              nhóm cơ đủ kích thích
            </Badge>
          </div>
          <p className="mt-1.5 text-slate-700 dark:text-slate-300">{activeAdaptedPlan.summaryVi}</p>
        </div>
      )}

      {/* 7-day Interactive Strip — Click ANY Past, Today, or Future Day */}
      <div className="grid grid-cols-7 gap-1.5">
        {DAY_LABELS_VI.map((dayLabel, idx) => {
          const cellDate = viewedWeekDates[idx];
          const cellKey = toDateKey(cellDate);
          const adaptedDay = activeAdaptedPlan?.days.find((d) => d.dayIndex === idx);
          const origId = schedule.days[idx] ?? null;
          const hasWorkout = adaptedDay ? adaptedDay.exercises.length > 0 : Boolean(origId);
          const done = completedDateKeys.has(cellKey);
          const isToday = cellKey === todayKey;
          const isPast = cellKey < todayKey;
          const isMissed = !done && !activeAdaptedPlan && isPast && Boolean(origId);

          return (
            <button
              key={cellKey}
              type="button"
              onClick={() => setInspectedDate(cellDate)}
              title={`Xem chi tiết ${DAY_FULL_LABELS_VI[idx]} (${cellDate.toLocaleDateString('vi-VN')})`}
              className={`group flex min-h-[74px] flex-col items-center justify-center rounded-xl border p-1.5 text-center transition hover:scale-[1.03] cursor-pointer ${
                isToday
                  ? 'border-cyan-400 bg-cyan-500/15 ring-1 ring-cyan-400/40'
                  : done
                    ? 'border-emerald-500/45 bg-emerald-500/12'
                    : isMissed
                      ? 'border-amber-500/40 bg-amber-500/10'
                      : 'border-slate-200 bg-slate-50 hover:border-cyan-400/50 dark:border-cyan-500/15 dark:bg-[#070C17]'
              }`}
            >
              <span className="text-[11px] font-extrabold text-slate-700 dark:text-slate-200">
                {dayLabel}
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                {cellDate.getDate()}/{cellDate.getMonth() + 1}
              </span>
              <div className="mt-1">
                {done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : hasWorkout ? (
                  <span
                    className={`inline-block h-2.5 w-2.5 rounded-full ${
                      adaptedDay?.isModified
                        ? 'bg-cyan-400 shadow-[0_0_8px_#00F0FF]'
                        : isMissed
                          ? 'bg-amber-400'
                          : 'bg-emerald-500/75'
                    }`}
                  />
                ) : (
                  <span className="text-[10px] text-slate-400">Nghỉ</span>
                )}
              </div>
              {adaptedDay?.isModified && hasWorkout && (
                <span className="mt-0.5 text-[9px] font-black text-cyan-400">BÙ</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Today's Action Row */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-cyan-500/20 dark:bg-[#070C17]">
        <div>
          <div className="font-display text-[10px] font-bold tracking-widest text-cyan-500 uppercase">
            NHIỆM VỤ HÔM NAY ({DAY_FULL_LABELS_VI[todayIdx]})
          </div>
          <div className="mt-0.5 text-sm font-extrabold text-slate-900 dark:text-slate-100">
            {todayTitle}
          </div>
          {todayExercises.length > 0 && (
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {todayExercises.length} bài tập •{' '}
              {todayExercises.reduce((s, e) => s + e.targetSets, 0)} working sets
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setInspectedDate(now)}>
            <Eye className="h-3.5 w-3.5" /> Xem bài tập
          </Button>
          {todayExercises.length > 0 && (
            <Button
              variant="cyber"
              size="sm"
              onClick={() => onStartDayWorkout(todayTitle, todayRoutineId, todayExercises)}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {todayCompleted ? 'Tập thêm' : 'Vào Phó bản'}
            </Button>
          )}
        </div>
      </div>

      {/* Day Inspector Modal (Past / Today / Future) */}
      <DayInspectorModal
        open={inspectedDate !== null}
        onClose={() => setInspectedDate(null)}
        date={inspectedDate}
        schedule={schedule}
        routinesById={routinesById}
        exercisesById={exercisesById}
        workouts={allWorkouts}
        unit={unit}
        onStartDayWorkout={onStartDayWorkout}
        onMarkDayBusy={openRecalculateForDay}
        onDeleteWorkout={onDeleteWorkout}
      />

      {/* Preview Modal for Adaptive Recalculated Weekly Plan */}
      <Modal
        open={previewPlan !== null}
        onClose={() => setPreviewPlan(null)}
        title="Kế hoạch điều phối lịch bù thông minh"
        subtitle={
          previewPlan
            ? `Báo nghỉ ${DAY_FULL_LABELS_VI[previewPlan.missedDayIndex]} (${previewPlan.missedRoutineName})`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {previewPlan && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/12 p-3">
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Bảo toàn tăng trưởng
                </div>
                <div className="font-display mt-0.5 text-2xl font-black text-emerald-500">
                  {previewPlan.preservationScore}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-cyan-500/20 dark:bg-[#070C17]">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Chiến lược tối ưu
                </div>
                <div className="mt-1 text-sm font-bold">
                  {previewPlan.strategy === 'shift'
                    ? 'Dịch chuyển ngày nghỉ'
                    : previewPlan.strategy === 'merge'
                      ? 'Ghép Compound & tinh gọn'
                      : 'Chuyển ưu tiên Thứ 2'}
                </div>
              </div>
              <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:col-span-1 dark:border-cyan-500/20 dark:bg-[#070C17]">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Nhóm cơ đủ kích thích
                </div>
                <div className="mt-1 text-sm font-bold">
                  {previewPlan.coveredMusclesCount} / {previewPlan.totalTargetMusclesCount} nhóm cơ
                </div>
              </div>
            </div>

            <p className="rounded-xl bg-slate-100 p-3 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
              {previewPlan.summaryVi}
            </p>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-500 uppercase dark:text-slate-400">
                Lịch các ngày từ {DAY_FULL_LABELS_VI[previewPlan.missedDayIndex]} đến Chủ Nhật
              </div>
              {previewPlan.days
                .filter((d) => d.dayIndex >= previewPlan.missedDayIndex)
                .map((d) => {
                  const totalSets = d.exercises.reduce((s, e) => s + e.targetSets, 0);
                  return (
                    <div
                      key={d.dayIndex}
                      className={`rounded-xl border p-3 ${
                        d.isModified
                          ? 'border-cyan-500/45 bg-cyan-500/10'
                          : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#070C17]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                            {DAY_FULL_LABELS_VI[d.dayIndex]}
                          </span>
                          <span className="text-sm font-bold">{d.label}</span>
                        </div>
                        {totalSets > 0 && (
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {totalSets} sets • ~{d.estimatedMinutes} phút
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{d.noteVi}</p>
                      {d.addedExerciseIds.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {d.addedExerciseIds.map((exId) => (
                            <Badge key={exId} tone="emerald">
                              + {exercisesById[exId]?.nameVi ?? exId}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            {previewPlan.nextWeekPriorityMuscles.length > 0 && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs">
                <div className="font-bold text-amber-700 dark:text-amber-300">
                  Ưu tiên Thứ 2 tuần sau:{' '}
                  {previewPlan.nextWeekPriorityMuscles.map((m) => MUSCLE_LABELS_VI[m]).join(', ')}
                </div>
                {previewPlan.suggestStreakShield && streakShields > 0 && (
                  <Button
                    variant="amber"
                    size="sm"
                    className="mt-2"
                    onClick={() => {
                      onUseStreakShield(currentWeekKey);
                      setPreviewPlan(null);
                    }}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Dùng 1 Khiên giữ chuỗi ({streakShields} đang có)
                  </Button>
                )}
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => setPreviewPlan(null)}>
                Để sau
              </Button>
              <Button
                variant="cyber"
                onClick={() => {
                  onApplyPlan(previewPlan);
                  setPreviewPlan(null);
                }}
              >
                <Sparkles className="h-4 w-4" />
                Áp dụng cho tuần này
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}
