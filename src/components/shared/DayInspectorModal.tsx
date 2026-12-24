import { useState } from 'react';
import { Calendar, Coffee, Play, Trash2, Trophy } from 'lucide-react';
import {
  formatDuration,
  formatWeight,
  getIsoWeekKey,
  getMondayDayIndex,
  toDateKey,
} from '../../domain/calculations';
import {
  DAY_FULL_LABELS_VI,
  type Exercise,
  type Routine,
  type RoutineExercise,
  type WeightUnit,
  type WeeklySchedule,
  type Workout,
} from '../../domain/types';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { MuscleImpactBadges } from './MuscleImpactBadges';
import { MuscleAnatomy3D } from './MuscleAnatomy3D';

interface DayInspectorModalProps {
  open: boolean;
  onClose: () => void;
  date: Date | null;
  schedule: WeeklySchedule;
  routinesById: Record<string, Routine>;
  exercisesById: Record<string, Exercise>;
  workouts: Workout[];
  unit: WeightUnit;
  onStartDayWorkout: (title: string, routineId: string | null, items: RoutineExercise[]) => void;
  onMarkDayBusy?: (dayIndex: number) => void;
  onDeleteWorkout?: (id: string) => void;
}

export function DayInspectorModal({
  open,
  onClose,
  date,
  schedule,
  routinesById,
  exercisesById,
  workouts,
  unit,
  onStartDayWorkout,
  onMarkDayBusy,
  onDeleteWorkout,
}: DayInspectorModalProps) {
  const [inspect3DEx, setInspect3DEx] = useState<Exercise | null>(null);

  if (!date) return null;

  const dateKey = toDateKey(date);
  const todayKey = toDateKey(new Date());
  const dayIdx = getMondayDayIndex(date);
  const weekKey = getIsoWeekKey(date);
  const currentWeekKey = getIsoWeekKey(new Date());

  const relation: 'past' | 'today' | 'future' =
    dateKey < todayKey ? 'past' : dateKey === todayKey ? 'today' : 'future';

  const dayWorkouts = workouts.filter(
    (w) => !w.deletedAt && toDateKey(new Date(w.completedAt)) === dateKey
  );

  // Resolve planned workout for this date (adapted plan applies if same ISO week)
  const adaptedDay =
    schedule.adaptedWeekKey === weekKey && schedule.adaptedPlan
      ? schedule.adaptedPlan.days.find((d) => d.dayIndex === dayIdx)
      : null;

  const plannedRoutineId = adaptedDay ? adaptedDay.sourceRoutineId : (schedule.days[dayIdx] ?? null);
  const plannedRoutine = plannedRoutineId ? routinesById[plannedRoutineId] : null;
  const plannedItems: RoutineExercise[] = adaptedDay
    ? adaptedDay.exercises
    : (plannedRoutine?.exercises ?? []);
  const plannedTitle = adaptedDay
    ? adaptedDay.label
    : plannedRoutine
      ? plannedRoutine.name
      : 'Ngày nghỉ hồi phục';

  const dateDisplay = `${DAY_FULL_LABELS_VI[dayIdx]}, ${date.toLocaleDateString('vi-VN')}`;

  return (
    <Modal
      open={open}
      onClose={() => {
        setInspect3DEx(null);
        onClose();
      }}
      title={dateDisplay}
      subtitle={
        relation === 'past'
          ? 'Xem lại lịch sử & bài tập ngày đã qua'
          : relation === 'today'
            ? 'Nhiệm vụ phó bản hôm nay'
            : 'Xem trước giáo án & nhóm cơ ngày sắp tới'
      }
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Status Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={relation === 'today' ? 'emerald' : relation === 'future' ? 'sky' : 'slate'}>
              <Calendar className="h-3 w-3" />
              {relation === 'past'
                ? 'Ngày trước'
                : relation === 'today'
                  ? 'Hôm nay'
                  : 'Ngày sắp tới'}
            </Badge>
            {adaptedDay?.isModified && (
              <Badge tone="sky">Lịch bù đã tối ưu</Badge>
            )}
          </div>

          {weekKey === currentWeekKey &&
            relation !== 'past' &&
            plannedItems.length > 0 &&
            dayWorkouts.length === 0 &&
            onMarkDayBusy && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  onClose();
                  onMarkDayBusy(dayIdx);
                }}
              >
                <Coffee className="h-3.5 w-3.5 text-amber-400" />
                Báo bận ngày này & Tính lịch bù
              </Button>
            )}
        </div>

        {/* Inline 3D Exercise Muscle Inspector if toggled */}
        {inspect3DEx && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-cyan-400">
                SOI GIẢI PHẪU 3D: {inspect3DEx.nameVi} ({inspect3DEx.nameEn})
              </div>
              <button
                type="button"
                onClick={() => setInspect3DEx(null)}
                className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
              >
                Ẩn 3D
              </button>
            </div>
            <MuscleAnatomy3D
              mode="exercise"
              primaryMuscle={inspect3DEx.primaryMuscle}
              secondaryMuscles={inspect3DEx.secondaryMuscles}
              heightClass="h-[260px]"
              compact
            />
          </div>
        )}

        {/* Section 1: Completed Workouts Logged on this Day */}
        {dayWorkouts.length > 0 && (
          <div className="space-y-3">
            <div className="font-display text-xs font-bold tracking-wider text-emerald-500 uppercase">
              Đã hoàn thành ({dayWorkouts.length} buổi)
            </div>
            {dayWorkouts.map((w) => (
              <div
                key={w.id}
                className="space-y-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/8 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-base font-extrabold">{w.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDuration(w.durationSeconds)} • {formatWeight(w.totalVolumeKg, unit)} • +
                      {w.xpEarned} XP
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {w.prCount > 0 && (
                      <Badge tone="amber">
                        <Trophy className="h-3 w-3" /> {w.prCount} PR
                      </Badge>
                    )}
                    {onDeleteWorkout && (
                      <button
                        type="button"
                        aria-label="Xóa buổi tập"
                        onClick={() => {
                          onDeleteWorkout(w.id);
                          if (dayWorkouts.length === 1) onClose();
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  {w.exercises.map((we) => {
                    const ex = exercisesById[we.exerciseId];
                    const doneSets = we.sets.filter((s) => s.completed);
                    return (
                      <div
                        key={we.id}
                        className="space-y-1.5 rounded-xl border border-slate-200 bg-white/80 p-2.5 dark:border-slate-800 dark:bg-[#080E1B]"
                      >
                        <div className="text-sm font-bold">
                          {ex ? `${ex.nameVi} — ${ex.nameEn}` : we.exerciseId}
                        </div>
                        {ex && (
                          <MuscleImpactBadges
                            exercise={ex}
                            compact
                            onInspect3D={() => setInspect3DEx(ex)}
                          />
                        )}
                        <div className="flex flex-wrap gap-1.5 pt-1 text-xs">
                          {doneSets.map((s, idx) => (
                            <span
                              key={s.id}
                              className={`rounded-md px-2 py-0.5 font-semibold ${
                                s.isPr
                                  ? 'bg-amber-500/20 text-amber-500'
                                  : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              #{idx + 1} ({s.type}): {formatWeight(s.weightKg, unit)} × {s.reps}
                              {s.isPr ? ' 🏆' : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Section 2: Planned / Upcoming / Missed Exercises for this Day */}
        {(dayWorkouts.length === 0 || relation !== 'past') && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-display text-xs font-bold tracking-wider text-cyan-500 uppercase">
                  {relation === 'past'
                    ? 'Lịch dự kiến (Chưa ghi nhận hoàn thành)'
                    : relation === 'today'
                      ? 'Giáo án mục tiêu hôm nay'
                      : 'Giáo án dự kiến ngày sắp tới'}
                </div>
                <div className="mt-0.5 text-base font-extrabold">{plannedTitle}</div>
                {adaptedDay?.noteVi && adaptedDay.isModified && (
                  <p className="text-xs text-cyan-600 dark:text-cyan-300">{adaptedDay.noteVi}</p>
                )}
              </div>
              {plannedItems.length > 0 && (
                <Badge tone="slate">
                  {plannedItems.length} bài •{' '}
                  {plannedItems.reduce((s, e) => s + e.targetSets, 0)} sets
                </Badge>
              )}
            </div>

            {plannedItems.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#080E1B]">
                Ngày này được xếp làm <strong>Ngày nghỉ hồi phục (Rest Day)</strong> để tổng hợp protein và tái tạo hệ thần kinh.
              </div>
            ) : (
              <div className="space-y-2">
                {plannedItems.map((item, idx) => {
                  const ex = exercisesById[item.exerciseId];
                  const isAdded = adaptedDay?.addedExerciseIds.includes(item.exerciseId);
                  return (
                    <div
                      key={`${item.exerciseId}-${idx}`}
                      className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-cyan-500/20 dark:bg-[#080E1B]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold">
                            <span>
                              {idx + 1}. {ex ? ex.nameVi : item.exerciseId}
                            </span>
                            {isAdded && <Badge tone="emerald">Ghép bù</Badge>}
                          </div>
                          {ex && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {ex.nameEn}
                            </div>
                          )}
                        </div>
                        <span className="font-display shrink-0 rounded-lg bg-cyan-500/15 px-2 py-1 text-xs font-bold text-cyan-600 dark:text-cyan-300">
                          {item.targetSets}×{item.repRangeMin}-{item.repRangeMax}
                        </span>
                      </div>

                      {ex && (
                        <MuscleImpactBadges
                          exercise={ex}
                          compact
                          onInspect3D={() => setInspect3DEx(ex)}
                        />
                      )}
                    </div>
                  );
                })}

                <Button
                  variant="cyber"
                  className="w-full"
                  onClick={() => {
                    onClose();
                    onStartDayWorkout(plannedTitle, plannedRoutineId, plannedItems);
                  }}
                >
                  <Play className="h-4 w-4 fill-current" />
                  {relation === 'future'
                    ? 'Tập sớm buổi này ngay'
                    : relation === 'past'
                      ? 'Tập bù buổi đã lỡ ngay'
                      : 'Vào Phó bản hôm nay'}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
