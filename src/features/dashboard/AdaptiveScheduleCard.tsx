import { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Coffee,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { computeAdaptiveWeeklyPlan } from '../../domain/adaptiveScheduleEngine';
import { getIsoWeekKey, getMondayDayIndex } from '../../domain/calculations';
import {
  DAY_FULL_LABELS_VI,
  DAY_LABELS_VI,
  MUSCLE_LABELS_VI,
  type AdaptedPlan,
  type Exercise,
  type MuscleGroup,
  type Routine,
  type RoutineExercise,
  type WeeklySchedule,
  type Workout,
} from '../../domain/types';
import type { MuscleRecoveryStatus } from '../../domain/recoveryEngine';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

interface AdaptiveScheduleCardProps {
  schedule: WeeklySchedule;
  routinesById: Record<string, Routine>;
  exercisesById: Record<string, Exercise>;
  workoutsInCurrentWeek: Workout[];
  recovery?: Record<MuscleGroup, MuscleRecoveryStatus>;
  streakShields: number;
  now?: Date;
  onStartDayWorkout: (title: string, routineId: string | null, exercises: RoutineExercise[]) => void;
  onApplyPlan: (plan: AdaptedPlan) => void;
  onRevertPlan: () => void;
  onUseStreakShield: (weekKey: string) => void;
}

export function AdaptiveScheduleCard({
  schedule,
  routinesById,
  exercisesById,
  workoutsInCurrentWeek,
  recovery,
  streakShields,
  now = new Date(),
  onStartDayWorkout,
  onApplyPlan,
  onRevertPlan,
  onUseStreakShield,
}: AdaptiveScheduleCardProps) {
  const weekKey = getIsoWeekKey(now);
  const todayIdx = getMondayDayIndex(now);
  const [previewPlan, setPreviewPlan] = useState<AdaptedPlan | null>(null);

  const completedDayIndices = useMemo(() => {
    const set = new Set<number>();
    for (const w of workoutsInCurrentWeek) {
      if (!w.deletedAt) {
        set.add(getMondayDayIndex(new Date(w.completedAt)));
      }
    }
    return Array.from(set);
  }, [workoutsInCurrentWeek]);

  const activeAdaptedPlan =
    schedule.adaptedWeekKey === weekKey && schedule.adaptedPlan ? schedule.adaptedPlan : null;

  // Detect an earlier missed scheduled day this week (if no adapted plan applied yet)
  const autoMissedDayIdx = useMemo(() => {
    if (activeAdaptedPlan) return null;
    for (let d = todayIdx - 1; d >= 0; d--) {
      if (schedule.days[d] && !completedDayIndices.includes(d)) {
        return d;
      }
    }
    return null;
  }, [activeAdaptedPlan, completedDayIndices, schedule.days, todayIdx]);

  const openRecalculateForDay = (missedIdx: number) => {
    const plan = computeAdaptiveWeeklyPlan({
      schedule,
      weekKey,
      missedDayIndex: missedIdx,
      completedDayIndices,
      routinesById,
      exercisesById,
      recovery,
    });
    setPreviewPlan(plan);
  };

  const todayAdapted = activeAdaptedPlan?.days.find((d) => d.dayIndex === todayIdx);
  const todayRoutineId = todayAdapted
    ? todayAdapted.sourceRoutineId
    : (schedule.days[todayIdx] ?? null);
  const todayRoutine = todayRoutineId ? routinesById[todayRoutineId] : null;
  const todayExercises = todayAdapted
    ? todayAdapted.exercises
    : (todayRoutine?.exercises ?? []);
  const todayTitle = todayAdapted
    ? todayAdapted.label
    : todayRoutine
      ? todayRoutine.name
      : 'Ngày nghỉ hồi phục';

  const todayCompleted = completedDayIndices.includes(todayIdx);

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-emerald-500" />
            <h2 className="text-base font-bold">Lịch tuần thông minh ({weekKey})</h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Báo bận bất cứ ngày nào — hệ thống tự tính lại lịch tuần để bảo toàn tăng cơ
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeAdaptedPlan && (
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
              <Coffee className="h-3.5 w-3.5 text-amber-500" />
              Hôm nay bận / Nghỉ 1 ngày
            </Button>
          )}
        </div>
      </div>

      {/* Auto-detected missed day earlier this week */}
      {autoMissedDayIdx !== null && (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <div>
              <strong>Phát hiện lỡ buổi {DAY_FULL_LABELS_VI[autoMissedDayIdx]}:</strong> Bạn chưa tập{' '}
              <span className="font-semibold">
                {routinesById[schedule.days[autoMissedDayIdx] ?? '']?.name ?? 'buổi đã lên lịch'}
              </span>
              . Tự động tính lại các buổi còn lại trong tuần để không mất đà tăng cơ?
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
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="emerald">
              Đang áp dụng lịch bù • Bảo toàn {activeAdaptedPlan.preservationScore}% tăng trưởng
            </Badge>
            <Badge tone="sky">
              {activeAdaptedPlan.coveredMusclesCount}/{activeAdaptedPlan.totalTargetMusclesCount} nhóm cơ đủ kích thích
            </Badge>
          </div>
          <p className="mt-1.5 text-slate-700 dark:text-slate-300">{activeAdaptedPlan.summaryVi}</p>
        </div>
      )}

      {/* 7-day strip */}
      <div className="grid grid-cols-7 gap-1.5">
        {DAY_LABELS_VI.map((dayLabel, idx) => {
          const adaptedDay = activeAdaptedPlan?.days.find((d) => d.dayIndex === idx);
          const origId = schedule.days[idx] ?? null;
          const hasWorkout = adaptedDay ? adaptedDay.exercises.length > 0 : Boolean(origId);
          const done = completedDayIndices.includes(idx);
          const isToday = idx === todayIdx;
          const isMissed = !done && !activeAdaptedPlan && idx < todayIdx && Boolean(origId);

          return (
            <button
              key={dayLabel}
              type="button"
              onClick={() => {
                if (hasWorkout && !done && idx >= todayIdx) {
                  openRecalculateForDay(idx);
                }
              }}
              title={
                adaptedDay
                  ? adaptedDay.label
                  : origId
                    ? routinesById[origId]?.name
                    : 'Ngày nghỉ'
              }
              className={`flex min-h-[64px] flex-col items-center justify-center rounded-xl border p-1.5 text-center transition cursor-pointer ${
                isToday
                  ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/40'
                  : done
                    ? 'border-emerald-500/30 bg-emerald-500/10'
                    : isMissed
                      ? 'border-amber-500/40 bg-amber-500/10'
                      : 'border-slate-200 bg-slate-50 dark:border-[#232D3F] dark:bg-[#0B0F17]'
              }`}
            >
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {dayLabel}
              </span>
              <div className="mt-1">
                {done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : hasWorkout ? (
                  <span
                    className={`inline-block h-2.5 w-2.5 rounded-full ${
                      adaptedDay?.isModified
                        ? 'bg-sky-400'
                        : isMissed
                          ? 'bg-amber-400'
                          : 'bg-emerald-500/70'
                    }`}
                  />
                ) : (
                  <span className="text-[10px] text-slate-400">Nghỉ</span>
                )}
              </div>
              {adaptedDay?.isModified && hasWorkout && (
                <span className="mt-0.5 text-[9px] font-bold text-sky-500">Bù</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Today's Action Row */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#232D3F] dark:bg-[#0B0F17]">
        <div>
          <div className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
            Hôm nay ({DAY_FULL_LABELS_VI[todayIdx]})
          </div>
          <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">
            {todayTitle}
          </div>
          {todayExercises.length > 0 && (
            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {todayExercises.length} bài tập •{' '}
              {todayExercises.reduce((s, e) => s + e.targetSets, 0)} working sets
              {todayAdapted?.noteVi && todayAdapted.isModified ? ` • ${todayAdapted.noteVi}` : ''}
            </div>
          )}
        </div>

        {todayExercises.length > 0 ? (
          <Button
            onClick={() => onStartDayWorkout(todayTitle, todayRoutineId, todayExercises)}
            className="w-full sm:w-auto"
          >
            <Play className="h-4 w-4 fill-current" />
            {todayCompleted ? 'Tập thêm buổi nữa' : 'Bắt đầu buổi tập hôm nay'}
          </Button>
        ) : (
          <Badge tone="slate">Hôm nay nghỉ hồi phục cơ bắp</Badge>
        )}
      </div>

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
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Bảo toàn tăng trưởng
                </div>
                <div className="mt-0.5 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {previewPlan.preservationScore}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#232D3F] dark:bg-[#0B0F17]">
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
              <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:col-span-1 dark:border-[#232D3F] dark:bg-[#0B0F17]">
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

            {/* Remaining days breakdown */}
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
                          ? 'border-sky-500/40 bg-sky-500/10'
                          : 'border-slate-200 bg-slate-50 dark:border-[#232D3F] dark:bg-[#0B0F17]'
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
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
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
                      onUseStreakShield(weekKey);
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
