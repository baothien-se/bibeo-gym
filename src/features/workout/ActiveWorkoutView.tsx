import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Disc3,
  Flame,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Trophy,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  calculateEpley1RM,
  calculateWorkoutVolume,
  displayWeightNumber,
  formatDuration,
  formatWeight,
  isWorkingSet,
  parseInputWeightToKg,
} from '../../domain/calculations';
import { computeOverloadSuggestion } from '../../domain/overloadEngine';
import {
  MUSCLE_LABELS_VI,
  type ActiveWorkout,
  type Exercise,
  type SetType,
  type WeightUnit,
  type Workout,
  type WorkoutSet,
} from '../../domain/types';
import { newId } from '../../data/repository';
import { useWakeLock } from '../../hooks/useWakeLock';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { MuscleImpactBadges } from '../../components/shared/MuscleImpactBadges';
import { MuscleAnatomy3D } from '../../components/shared/MuscleAnatomy3D';
import {
  ParticleBurstOverlay,
  type FloatingBurstEvent,
} from '../../components/shared/ParticleBurst';
import { RestTimerBar } from './RestTimerBar';

interface ActiveWorkoutViewProps {
  activeWorkout: ActiveWorkout;
  exercises: Exercise[];
  workoutsHistory: Workout[];
  unit: WeightUnit;
  soundEnabled: boolean;
  wakeLockPreferred: boolean;
  restRemainingSeconds: number;
  restTotalSeconds: number;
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

const SET_TYPES: SetType[] = ['N', 'W', 'D', 'F'];

const SET_TYPE_STYLES: Record<SetType, string> = {
  N: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  W: 'bg-sky-500/20 text-sky-600 dark:text-sky-300',
  D: 'bg-purple-500/20 text-purple-600 dark:text-purple-300',
  F: 'bg-rose-500/20 text-rose-600 dark:text-rose-300',
};

export function ActiveWorkoutView({
  activeWorkout,
  exercises,
  workoutsHistory,
  unit,
  soundEnabled,
  wakeLockPreferred,
  restRemainingSeconds,
  restTotalSeconds,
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
}: ActiveWorkoutViewProps) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [wakeLockOn, setWakeLockOn] = useState(wakeLockPreferred);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [inspect3DEx, setInspect3DEx] = useState<Exercise | null>(null);
  const [comboCount, setComboCount] = useState(0);
  const [bursts, setBursts] = useState<FloatingBurstEvent[]>([]);

  const pushBurst = (label: string, tone: FloatingBurstEvent['tone'] = 'cyan') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setBursts((prev) => [...prev.slice(-2), { id, label, tone }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 950);
  };

  const wakeLock = useWakeLock(wakeLockOn);

  useEffect(() => {
    const tick = () => {
      setElapsedSec(
        Math.max(0, Math.floor((Date.now() - new Date(activeWorkout.startedAt).getTime()) / 1000))
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeWorkout.startedAt]);

  const exercisesById = useMemo(
    () => Object.fromEntries(exercises.filter((e) => !e.deletedAt).map((e) => [e.id, e])),
    [exercises]
  );

  // Previous session sets and historical best 1RM per exercise
  const historyMeta = useMemo(() => {
    const prevSets = new Map<string, WorkoutSet[]>();
    const best1Rm = new Map<string, number>();

    const sorted = [...workoutsHistory]
      .filter((w) => !w.deletedAt)
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

    for (const w of sorted) {
      for (const we of w.exercises) {
        const done = we.sets.filter((s) => isWorkingSet(s));
        if (!prevSets.has(we.exerciseId) && done.length > 0) {
          prevSets.set(we.exerciseId, done);
        }
        for (const s of done) {
          const est = calculateEpley1RM(s.weightKg, s.reps);
          best1Rm.set(we.exerciseId, Math.max(best1Rm.get(we.exerciseId) ?? 0, est));
        }
      }
    }
    return { prevSets, best1Rm };
  }, [workoutsHistory]);

  const totalVolumeKg = calculateWorkoutVolume(activeWorkout.exercises);

  const updateExercise = (weId: string, updater: (we: ActiveWorkout['exercises'][number]) => ActiveWorkout['exercises'][number]) => {
    onUpdateActive({
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((we) => (we.id === weId ? updater(we) : we)),
    });
  };

  const addExerciseToWorkout = (ex: Exercise) => {
    const lastSets = historyMeta.prevSets.get(ex.id);
    const defaultWeight = lastSets?.[0]?.weightKg ?? 0;
    const defaultReps = lastSets?.[0]?.reps ?? 10;

    onUpdateActive({
      ...activeWorkout,
      exercises: [
        ...activeWorkout.exercises,
        {
          id: newId('we'),
          exerciseId: ex.id,
          restSeconds: ex.isCompound ? 120 : 75,
          sets: Array.from({ length: 3 }, () => ({
            id: newId('set'),
            type: 'N' as const,
            weightKg: defaultWeight,
            reps: defaultReps,
            completed: false,
          })),
        },
      ],
    });
    setPickerOpen(false);
    setPickerQuery('');
  };

  const filteredPickerExercises = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return exercises
      .filter((e) => !e.deletedAt)
      .filter(
        (e) =>
          !q ||
          e.nameVi.toLowerCase().includes(q) ||
          e.nameEn.toLowerCase().includes(q) ||
          MUSCLE_LABELS_VI[e.primaryMuscle].toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [exercises, pickerQuery]);

  return (
    <div className="space-y-4">
      <ParticleBurstOverlay events={bursts} />

      {/* Top Sticky Action Bar */}
      <Card className="sticky top-14 z-20 lg:top-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                aria-label="Tên buổi tập"
                value={activeWorkout.name}
                onChange={(e) => onUpdateActive({ ...activeWorkout, name: e.target.value })}
                className="min-w-[160px] flex-1 bg-transparent text-lg font-extrabold outline-none focus:underline"
              />
              {comboCount > 0 && (
                <Badge tone="amber" className="font-display">
                  <Flame className="h-3 w-3" /> COMBO ×{comboCount}
                </Badge>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Thời gian: {formatDuration(elapsedSec)}</span>
              <span>•</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                Volume: {formatWeight(totalVolumeKg, unit)}
              </span>
              {wakeLock.supported && (
                <button
                  type="button"
                  onClick={() => setWakeLockOn((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                    wakeLockOn
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      : 'bg-slate-200 text-slate-500 dark:bg-slate-800'
                  }`}
                >
                  <Sun className="h-3 w-3" />
                  {wakeLockOn ? 'Giữ sáng: Bật' : 'Giữ sáng: Tắt'}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="danger" size="sm" onClick={() => setConfirmDiscard(true)}>
              Hủy
            </Button>
            <Button onClick={() => onFinishWorkout(activeWorkout)}>
              <CheckCircle2 className="h-4 w-4" />
              Hoàn thành buổi tập
            </Button>
          </div>
        </div>
      </Card>

      {/* Rest Timer Bar */}
      <RestTimerBar
        remainingSeconds={restRemainingSeconds}
        totalSeconds={restTotalSeconds}
        soundEnabled={soundEnabled}
        onAdjust={onAdjustRestTimer}
        onStartPreset={onStartRestTimer}
        onSkip={onSkipRestTimer}
        onToggleSound={onToggleSound}
      />

      {/* Exercise Cards */}
      {activeWorkout.exercises.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Buổi tập chưa có bài nào. Hãy thêm bài tập đầu tiên bên dưới!
          </p>
        </Card>
      ) : (
        activeWorkout.exercises.map((we) => {
          const ex = exercisesById[we.exerciseId];
          const prevSets = historyMeta.prevSets.get(we.exerciseId) ?? [];
          const prevBest1Rm = historyMeta.best1Rm.get(we.exerciseId) ?? 0;
          const overload = ex ? computeOverloadSuggestion(ex, workoutsHistory) : null;

          return (
            <Card key={we.id} className="space-y-3">
              {/* Exercise Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                    {ex ? ex.nameVi : we.exerciseId}
                  </h3>
                  {ex && (
                    <>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{ex.nameEn}</div>
                      <MuscleImpactBadges
                        exercise={ex}
                        compact
                        onInspect3D={() => setInspect3DEx(ex)}
                      />
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Mở máy tính đĩa tạ cho bài này"
                    onClick={() => {
                      const firstW = we.sets[0]?.weightKg ?? 60;
                      onOpenPlatesWithWeight(displayWeightNumber(firstW || 60, unit), (appliedDisplay) => {
                        const kg = parseInputWeightToKg(appliedDisplay, unit);
                        updateExercise(we.id, (cur) => ({
                          ...cur,
                          sets: cur.sets.map((s) => (s.completed ? s : { ...s, weightKg: kg })),
                        }));
                      });
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Disc3 className="h-4 w-4 text-emerald-500" />
                  </button>
                  <button
                    type="button"
                    aria-label="Xóa bài tập khỏi buổi"
                    onClick={() =>
                      onUpdateActive({
                        ...activeWorkout,
                        exercises: activeWorkout.exercises.filter((item) => item.id !== we.id),
                      })
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Smart Progressive Overload Pill */}
              {overload && (
                <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2">
                    {overload.plateauDetected ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    ) : (
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    )}
                    <div>
                      <div className="font-bold text-emerald-800 dark:text-emerald-300">
                        Mục tiêu hôm nay: {formatWeight(overload.targetWeightKg, unit)} ×{' '}
                        {overload.targetReps} reps
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">{overload.reasonVi}</div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="shrink-0"
                    onClick={() =>
                      updateExercise(we.id, (cur) => ({
                        ...cur,
                        sets: cur.sets.map((s) =>
                          s.completed || s.type === 'W'
                            ? s
                            : { ...s, weightKg: overload.targetWeightKg, reps: overload.targetReps }
                        ),
                      }))
                    }
                  >
                    Áp dụng 1 chạm
                  </Button>
                </div>
              )}

              {/* Set Table Header */}
              <div className="grid grid-cols-[44px_1fr_84px_72px_58px_46px] items-center gap-1.5 px-1 text-[11px] font-bold text-slate-500 uppercase dark:text-slate-400">
                <span>Set</span>
                <span>Trước</span>
                <span className="text-center">{unit}</span>
                <span className="text-center">Reps</span>
                <span className="text-center">RPE</span>
                <span className="text-center">Xong</span>
              </div>

              {/* Set Rows */}
              <div className="space-y-1.5">
                {we.sets.map((set, setIdx) => {
                  const prevRef = prevSets[setIdx];
                  const curEst1Rm =
                    set.type !== 'W' && set.weightKg > 0 && set.reps > 0
                      ? calculateEpley1RM(set.weightKg, set.reps)
                      : 0;
                  const livePr =
                    set.completed &&
                    set.type !== 'W' &&
                    prevBest1Rm > 0 &&
                    curEst1Rm > prevBest1Rm + 0.2;

                  return (
                    <div
                      key={set.id}
                      className={`grid grid-cols-[44px_1fr_84px_72px_58px_46px] items-center gap-1.5 rounded-xl p-1 transition ${
                        set.completed
                          ? 'bg-emerald-500/12 ring-1 ring-emerald-500/30'
                          : 'bg-slate-50 dark:bg-[#0B0F17]'
                      }`}
                    >
                      {/* Cycle Set Type (N -> W -> D -> F) */}
                      <button
                        type="button"
                        title="Đổi loại set: N (Chính), W (Khởi động), D (Drop), F (Failure)"
                        onClick={() => {
                          const nextType =
                            SET_TYPES[(SET_TYPES.indexOf(set.type) + 1) % SET_TYPES.length];
                          updateExercise(we.id, (cur) => ({
                            ...cur,
                            sets: cur.sets.map((s) =>
                              s.id === set.id ? { ...s, type: nextType } : s
                            ),
                          }));
                        }}
                        className={`flex h-11 w-11 items-center justify-center rounded-xl text-xs font-extrabold cursor-pointer ${SET_TYPE_STYLES[set.type]}`}
                      >
                        {set.type === 'N' ? setIdx + 1 : set.type}
                      </button>

                      {/* Previous Hint + Live 1RM/PR */}
                      <div className="min-w-0 px-1 text-xs">
                        {prevRef ? (
                          <div className="truncate font-medium text-slate-500 dark:text-slate-400">
                            {displayWeightNumber(prevRef.weightKg, unit)}×{prevRef.reps}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                        {livePr ? (
                          <Badge tone="amber" className="mt-0.5 px-1.5 py-0 text-[10px]">
                            <Trophy className="h-2.5 w-2.5" /> PR!
                          </Badge>
                        ) : curEst1Rm > 0 ? (
                          <div className="text-[10px] text-slate-400">
                            1RM ~{displayWeightNumber(curEst1Rm, unit)}
                          </div>
                        ) : null}
                      </div>

                      {/* Weight Input */}
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label={`Mức tạ set ${setIdx + 1}`}
                        value={
                          set.weightKg === 0 ? '' : String(displayWeightNumber(set.weightKg, unit))
                        }
                        placeholder="0"
                        onChange={(e) => {
                          const val = Number.parseFloat(e.target.value);
                          const kg = Number.isFinite(val) ? parseInputWeightToKg(val, unit) : 0;
                          updateExercise(we.id, (cur) => ({
                            ...cur,
                            sets: cur.sets.map((s) => (s.id === set.id ? { ...s, weightKg: kg } : s)),
                          }));
                        }}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-2 text-center text-sm font-bold outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#131A26]"
                      />

                      {/* Reps Input */}
                      <input
                        type="number"
                        inputMode="numeric"
                        aria-label={`Số rep set ${setIdx + 1}`}
                        value={set.reps === 0 ? '' : String(set.reps)}
                        placeholder="0"
                        onChange={(e) => {
                          const val = Math.max(0, Number.parseInt(e.target.value, 10) || 0);
                          updateExercise(we.id, (cur) => ({
                            ...cur,
                            sets: cur.sets.map((s) => (s.id === set.id ? { ...s, reps: val } : s)),
                          }));
                        }}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-2 text-center text-sm font-bold outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#131A26]"
                      />

                      {/* RPE Select */}
                      <select
                        aria-label={`RPE set ${setIdx + 1}`}
                        value={set.rpe ?? ''}
                        onChange={(e) => {
                          const val = e.target.value ? Number(e.target.value) : undefined;
                          updateExercise(we.id, (cur) => ({
                            ...cur,
                            sets: cur.sets.map((s) => (s.id === set.id ? { ...s, rpe: val } : s)),
                          }));
                        }}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-1 text-center text-xs font-semibold outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#131A26]"
                      >
                        <option value="">-</option>
                        <option value="6">6</option>
                        <option value="7">7</option>
                        <option value="7.5">7.5</option>
                        <option value="8">8</option>
                        <option value="8.5">8.5</option>
                        <option value="9">9</option>
                        <option value="9.5">9.5</option>
                        <option value="10">10</option>
                      </select>

                      {/* Complete Set Checkmark */}
                      <button
                        type="button"
                        aria-label={`Hoàn thành set ${setIdx + 1}`}
                        onClick={() => {
                          const nextDone = !set.completed;
                          updateExercise(we.id, (cur) => ({
                            ...cur,
                            sets: cur.sets.map((s) =>
                              s.id === set.id ? { ...s, completed: nextDone } : s
                            ),
                          }));
                          if (nextDone) {
                            const isNewPr =
                              set.type !== 'W' &&
                              prevBest1Rm > 0 &&
                              curEst1Rm > prevBest1Rm + 0.2;
                            setComboCount((c) => {
                              const nextCombo = c + 1;
                              if (isNewPr) {
                                onPlayPrCrit?.();
                                pushBurst(`CRIT PR! +50 XP • COMBO ×${nextCombo}`, 'amber');
                              } else {
                                onPlaySetHit?.();
                                const dmg = Math.round(set.weightKg * set.reps);
                                pushBurst(
                                  dmg > 0
                                    ? `-${dmg} BOSS HP • COMBO ×${nextCombo}`
                                    : `+10 XP • COMBO ×${nextCombo}`,
                                  'cyan'
                                );
                              }
                              return nextCombo;
                            });
                            onStartRestTimer(we.restSeconds || 90);
                          }
                        }}
                        className={`flex h-11 w-11 items-center justify-center rounded-xl transition cursor-pointer ${
                          set.completed
                            ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/30'
                            : 'bg-slate-200 text-slate-500 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <Check className="h-5 w-5 stroke-[2.5]" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Add / Remove Set Row */}
              <div className="flex items-center justify-between pt-1">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const last = we.sets[we.sets.length - 1];
                    updateExercise(we.id, (cur) => ({
                      ...cur,
                      sets: [
                        ...cur.sets,
                        {
                          id: newId('set'),
                          type: 'N',
                          weightKg: last?.weightKg ?? 0,
                          reps: last?.reps ?? 10,
                          completed: false,
                        },
                      ],
                    }));
                  }}
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm Set
                </Button>
                {we.sets.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateExercise(we.id, (cur) => ({
                        ...cur,
                        sets: cur.sets.slice(0, -1),
                      }))
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-500 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" /> Bớt set cuối
                  </button>
                )}
              </div>
            </Card>
          );
        })
      )}

      {/* Add Exercise Button */}
      <Button variant="secondary" size="lg" className="w-full" onClick={() => setPickerOpen(true)}>
        <Plus className="h-5 w-5" />
        Thêm bài tập vào buổi tập
      </Button>

      {/* Exercise Picker Modal */}
      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Chọn bài tập để thêm"
        subtitle="Tìm theo tên tiếng Việt, tiếng Anh hoặc nhóm cơ"
      >
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm ví dụ: Đẩy ngực, Squat, Lưng xô..."
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-10 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B0F17]"
            />
          </div>
          <div className="max-h-80 space-y-1.5 overflow-y-auto">
            {filteredPickerExercises.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => addExerciseToWorkout(ex)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition hover:border-emerald-500 dark:border-[#232D3F] dark:bg-[#0B0F17] cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold">{ex.nameVi}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{ex.nameEn}</div>
                </div>
                <Badge tone="emerald">{MUSCLE_LABELS_VI[ex.primaryMuscle]}</Badge>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* 3D Exercise Muscle Inspector Modal */}
      <Modal
        open={inspect3DEx !== null}
        onClose={() => setInspect3DEx(null)}
        title={inspect3DEx ? `Giải phẫu 3D: ${inspect3DEx.nameVi}` : ''}
        subtitle={inspect3DEx?.nameEn}
      >
        {inspect3DEx && (
          <div className="space-y-4">
            <MuscleAnatomy3D
              mode="exercise"
              primaryMuscle={inspect3DEx.primaryMuscle}
              secondaryMuscles={inspect3DEx.secondaryMuscles}
              heightClass="h-[320px]"
            />
            <MuscleImpactBadges exercise={inspect3DEx} />
            {inspect3DEx.instructions.length > 0 && (
              <ol className="list-decimal space-y-1.5 pl-5 text-xs text-slate-600 dark:text-slate-300">
                {inspect3DEx.instructions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            )}
          </div>
        )}
      </Modal>

      {/* Confirm Discard Modal */}
      <Modal
        open={confirmDiscard}
        onClose={() => setConfirmDiscard(false)}
        title="Hủy buổi tập đang diễn ra?"
        maxWidthClass="max-w-sm"
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Toàn bộ các set vừa ghi trong buổi này sẽ bị xóa và không lưu vào lịch sử.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmDiscard(false)}>
            Quay lại tập
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setConfirmDiscard(false);
              onDiscardWorkout();
            }}
          >
            Xác nhận hủy
          </Button>
        </div>
      </Modal>
    </div>
  );
}
