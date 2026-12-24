import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Info } from 'lucide-react';
import {
  EQUIPMENT_LABELS_VI,
  EQUIPMENT_LIST,
  MUSCLE_GROUPS,
  MUSCLE_LABELS_VI,
  type Equipment,
  type Exercise,
  type MuscleGroup,
} from '../../domain/types';
import { newId } from '../../data/repository';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { MuscleImpactBadges } from '../../components/shared/MuscleImpactBadges';
import { MuscleAnatomy3D } from '../../components/shared/MuscleAnatomy3D';

interface ExerciseLibraryTabProps {
  exercises: Exercise[];
  initialMuscleFilter?: MuscleGroup | 'all';
  onSaveExercise: (ex: Omit<Exercise, 'updatedAt'>) => void;
  onDeleteExercise: (id: string) => void;
}

export function ExerciseLibraryTab({
  exercises,
  initialMuscleFilter = 'all',
  onSaveExercise,
  onDeleteExercise,
}: ExerciseLibraryTabProps) {
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'all'>(initialMuscleFilter);
  const [equipmentFilter, setEquipmentFilter] = useState<Equipment | 'all'>('all');
  const [detailEx, setDetailEx] = useState<Exercise | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [nameVi, setNameVi] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [primaryMuscle, setPrimaryMuscle] = useState<MuscleGroup>('chest');
  const [equipment, setEquipment] = useState<Equipment>('barbell');
  const [isCompound, setIsCompound] = useState(true);
  const [notesText, setNotesText] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises
      .filter((e) => !e.deletedAt)
      .filter((e) => muscleFilter === 'all' || e.primaryMuscle === muscleFilter)
      .filter((e) => equipmentFilter === 'all' || e.equipment === equipmentFilter)
      .filter(
        (e) =>
          !q ||
          e.nameVi.toLowerCase().includes(q) ||
          e.nameEn.toLowerCase().includes(q) ||
          MUSCLE_LABELS_VI[e.primaryMuscle].toLowerCase().includes(q)
      );
  }, [exercises, query, muscleFilter, equipmentFilter]);

  const handleCreate = () => {
    if (!nameVi.trim()) return;
    onSaveExercise({
      id: newId('ex-custom'),
      nameVi: nameVi.trim(),
      nameEn: nameEn.trim() || nameVi.trim(),
      primaryMuscle,
      secondaryMuscles: [],
      equipment,
      isCompound,
      instructions: notesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      isCustom: true,
    });
    setNameVi('');
    setNameEn('');
    setNotesText('');
    setFormOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm bài tập (tiếng Việt hoặc English)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pr-3 pl-10 text-sm outline-none focus:border-emerald-500 dark:border-[#232D3F] dark:bg-[#131A26]"
          />
        </div>
        <select
          aria-label="Lọc dụng cụ"
          value={equipmentFilter}
          onChange={(e) => setEquipmentFilter(e.target.value as Equipment | 'all')}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-emerald-500 dark:border-[#232D3F] dark:bg-[#131A26]"
        >
          <option value="all">Tất cả dụng cụ</option>
          {EQUIPMENT_LIST.map((eq) => (
            <option key={eq} value={eq}>
              {EQUIPMENT_LABELS_VI[eq]}
            </option>
          ))}
        </select>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" /> Tạo bài tập riêng
        </Button>
      </div>

      {/* Muscle Group Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setMuscleFilter('all')}
          className={`min-h-[36px] rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
            muscleFilter === 'all'
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-200/70 text-slate-700 hover:bg-slate-300/70 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          Tất cả ({exercises.filter((e) => !e.deletedAt).length})
        </button>
        {MUSCLE_GROUPS.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMuscleFilter(m)}
            className={`min-h-[36px] rounded-full px-3 text-xs font-semibold transition cursor-pointer ${
              muscleFilter === m
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-200/70 text-slate-700 hover:bg-slate-300/70 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {MUSCLE_LABELS_VI[m]}
          </button>
        ))}
      </div>

      {/* Exercise Cards Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((ex) => (
          <Card key={ex.id} className="flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold">{ex.nameVi}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{ex.nameEn}</p>
                </div>
                {ex.isCustom && (
                  <button
                    type="button"
                    aria-label={`Xóa ${ex.nameVi}`}
                    onClick={() => onDeleteExercise(ex.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="mt-2.5 space-y-1.5">
                <MuscleImpactBadges exercise={ex} compact />
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="slate">{EQUIPMENT_LABELS_VI[ex.equipment]}</Badge>
                  {ex.isCompound && <Badge tone="sky">Đa khớp (Compound)</Badge>}
                </div>
              </div>
            </div>
            <Button variant="ghost" size="sm" className="justify-start px-0 text-cyan-500" onClick={() => setDetailEx(ex)}>
              <Info className="h-3.5 w-3.5 text-cyan-400" />
              Xem mô phỏng cơ 3D & hướng dẫn kỹ thuật
            </Button>
          </Card>
        ))}
      </div>

      {/* Detail Modal with 3D Interactive Muscle Activation */}
      <Modal
        open={detailEx !== null}
        onClose={() => setDetailEx(null)}
        title={detailEx?.nameVi ?? ''}
        subtitle={detailEx?.nameEn}
        maxWidthClass="max-w-2xl"
      >
        {detailEx && (
          <div className="space-y-4">
            <MuscleAnatomy3D
              mode="exercise"
              primaryMuscle={detailEx.primaryMuscle}
              secondaryMuscles={detailEx.secondaryMuscles}
              heightClass="h-[300px] sm:h-[340px]"
            />
            <div className="space-y-2">
              <MuscleImpactBadges exercise={detailEx} />
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="slate">Dụng cụ: {EQUIPMENT_LABELS_VI[detailEx.equipment]}</Badge>
                <Badge tone={detailEx.isCompound ? 'sky' : 'slate'}>
                  {detailEx.isCompound ? 'Bài đa khớp (Compound)' : 'Bài cô lập (Isolation)'}
                </Badge>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-500 uppercase dark:text-slate-400">
                Hướng dẫn thực hiện
              </div>
              {detailEx.instructions.length > 0 ? (
                <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-300">
                  {detailEx.instructions.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-slate-500">Chưa có ghi chú hướng dẫn cho bài này.</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create Custom Exercise Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Thêm bài tập cá nhân"
        subtitle="Bài tập riêng sẽ tự động lưu và đồng bộ cùng tài khoản của bạn"
      >
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-500">Tên tiếng Việt *</span>
            <input
              type="text"
              value={nameVi}
              onChange={(e) => setNameVi(e.target.value)}
              placeholder="VD: Đẩy ngực máy Smith"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B0F17]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-500">Tên tiếng Anh (tùy chọn)</span>
            <input
              type="text"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="VD: Smith Machine Bench Press"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B0F17]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-500">Nhóm cơ chính</span>
              <select
                value={primaryMuscle}
                onChange={(e) => setPrimaryMuscle(e.target.value as MuscleGroup)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              >
                {MUSCLE_GROUPS.map((m) => (
                  <option key={m} value={m}>
                    {MUSCLE_LABELS_VI[m]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-500">Dụng cụ</span>
              <select
                value={equipment}
                onChange={(e) => setEquipment(e.target.value as Equipment)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
              >
                {EQUIPMENT_LIST.map((eq) => (
                  <option key={eq} value={eq}>
                    {EQUIPMENT_LABELS_VI[eq]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={isCompound}
              onChange={(e) => setIsCompound(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
            Bài đa khớp (Compound — ưu tiên giữ khi điều phối lịch bù)
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-500">
              Hướng dẫn kỹ thuật (mỗi dòng 1 bước)
            </span>
            <textarea
              rows={3}
              value={notesText}
              onChange={(e) => setNotesText(e.target.value)}
              placeholder="Bước 1...&#10;Bước 2..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B0F17]"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleCreate} disabled={!nameVi.trim()}>
              Lưu bài tập
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
