import { Award, Download, Flame, Sparkles, Trophy } from 'lucide-react';
import { countCompletedWorkingSets, formatDuration, formatWeight } from '../../domain/calculations';
import { getFunVolumeComparison, getLevelInfo } from '../../domain/gamificationEngine';
import type { Exercise, WeightUnit, Workout } from '../../domain/types';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { downloadWorkoutSharePng } from '../../components/shared/WorkoutShareCardCanvas';

interface WorkoutSummaryModalProps {
  open: boolean;
  onClose: () => void;
  workout: Workout | null;
  previousXp: number;
  newXp: number;
  exercisesById: Record<string, Exercise>;
  displayName: string;
  unit: WeightUnit;
  onDownloaded?: () => void;
}

export function WorkoutSummaryModal({
  open,
  onClose,
  workout,
  previousXp,
  newXp,
  exercisesById,
  displayName,
  unit,
  onDownloaded,
}: WorkoutSummaryModalProps) {
  if (!workout) return null;

  const prevLevel = getLevelInfo(previousXp);
  const nextLevel = getLevelInfo(newXp);
  const leveledUp = nextLevel.level > prevLevel.level;
  const fun = getFunVolumeComparison(workout.totalVolumeKg);
  const setsDone = countCompletedWorkingSets(workout.exercises);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chúc mừng hoàn thành buổi tập!"
      subtitle={workout.name}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {leveledUp && (
          <div className="flex items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/15 p-3.5 text-amber-800 dark:text-amber-200">
            <Sparkles className="h-6 w-6 shrink-0 text-amber-400" />
            <div>
              <div className="text-sm font-extrabold">
                THĂNG CẤP! LV.{nextLevel.level} — {nextLevel.titleVi}
              </div>
              <div className="text-xs opacity-90">
                Bạn vừa mở khóa cấp độ mới nhờ sự kỷ luật tuyệt vời!
              </div>
            </div>
          </div>
        )}

        {/* 4 Key Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#232D3F] dark:bg-[#0B0F17]">
            <div className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
              Thời lượng
            </div>
            <div className="mt-1 text-xl font-extrabold text-sky-500">
              {formatDuration(workout.durationSeconds)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#232D3F] dark:bg-[#0B0F17]">
            <div className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
              Tổng Volume
            </div>
            <div className="mt-1 text-xl font-extrabold text-emerald-500">
              {formatWeight(workout.totalVolumeKg, unit)}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#232D3F] dark:bg-[#0B0F17]">
            <div className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
              Working Sets
            </div>
            <div className="mt-1 text-xl font-extrabold">{setsDone} sets</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#232D3F] dark:bg-[#0B0F17]">
            <div className="text-[11px] font-semibold text-slate-500 uppercase dark:text-slate-400">
              Kỷ lục mới (PR)
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xl font-extrabold text-amber-500">
              <Trophy className="h-5 w-5" /> {workout.prCount} PR
            </div>
          </div>
        </div>

        {/* Fun Volume Comparison */}
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
          <div className="text-3xl">{fun.emoji}</div>
          <p className="mt-1.5 text-sm font-bold text-emerald-800 dark:text-emerald-300">
            {fun.descriptionVi}
          </p>
        </div>

        {/* XP Earned */}
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-[#232D3F] dark:bg-[#0B0F17]">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-400" />
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Điểm kinh nghiệm nhận được
              </div>
              <div className="text-sm font-extrabold">
                LV.{nextLevel.level} • {nextLevel.titleVi}
              </div>
            </div>
          </div>
          <Badge tone="amber">
            <Flame className="h-3.5 w-3.5" /> +{workout.xpEarned} XP
          </Badge>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            onClick={() => {
              const ok = downloadWorkoutSharePng(workout, exercisesById, newXp, displayName);
              if (ok) onDownloaded?.();
            }}
          >
            <Download className="h-4 w-4" />
            Tải thẻ tổng kết (PNG)
          </Button>
          <Button onClick={onClose}>Hoàn tất</Button>
        </div>
      </div>
    </Modal>
  );
}
