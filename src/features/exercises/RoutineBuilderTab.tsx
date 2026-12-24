import { useMemo, useState } from 'react';
import { Copy, Edit3, Play, Plus, Trash2, X } from 'lucide-react';
import type { Exercise, Routine, RoutineExercise } from '../../domain/types';
import { newId } from '../../data/repository';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { MuscleImpactBadges } from '../../components/shared/MuscleImpactBadges';

interface RoutineBuilderTabProps {
  routines: Routine[];
  exercises: Exercise[];
  onSaveRoutine: (routine: Omit<Routine, 'updatedAt'>) => void;
  onDeleteRoutine: (id: string) => void;
  onStartRoutine: (routine: Routine) => void;
}

export function RoutineBuilderTab({
  routines,
  exercises,
  onSaveRoutine,
  onDeleteRoutine,
  onStartRoutine,
}: RoutineBuilderTabProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [items, setItems] = useState<RoutineExercise[]>([]);
  const [addExerciseId, setAddExerciseId] = useState('');

  const activeExercises = useMemo(() => exercises.filter((e) => !e.deletedAt), [exercises]);
  const exercisesById = useMemo(
    () => Object.fromEntries(activeExercises.map((e) => [e.id, e])),
    [activeExercises]
  );

  const openNew = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setItems([]);
    setAddExerciseId(activeExercises[0]?.id ?? '');
    setEditorOpen(true);
  };

  const openEdit = (r: Routine) => {
    setEditingId(r.id);
    setName(r.name);
    setDescription(r.description);
    setItems(r.exercises.map((e) => ({ ...e })));
    setAddExerciseId(activeExercises[0]?.id ?? '');
    setEditorOpen(true);
  };

  const duplicateRoutine = (r: Routine) => {
    onSaveRoutine({
      id: newId('rt'),
      name: `${r.name} (Bản sao)`,
      description: r.description,
      isTemplate: false,
      exercises: r.exercises.map((e) => ({ ...e })),
    });
  };

  const handleSave = () => {
    if (!name.trim() || items.length === 0) return;
    onSaveRoutine({
      id: editingId ?? newId('rt'),
      name: name.trim(),
      description: description.trim(),
      isTemplate: false,
      exercises: items,
    });
    setEditorOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Quản lý giáo án mẫu và tự thiết kế giáo án riêng theo mục tiêu của bạn
        </p>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Tạo giáo án mới
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {routines
          .filter((r) => !r.deletedAt)
          .map((r) => (
            <Card key={r.id} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold">{r.name}</h3>
                      {r.isTemplate && <Badge tone="sky">Mẫu chuẩn</Badge>}
                    </div>
                    {r.description && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {r.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Sửa ${r.name}`}
                      onClick={() => openEdit(r)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Nhân bản ${r.name}`}
                      onClick={() => duplicateRoutine(r)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    {!r.isTemplate && (
                      <button
                        type="button"
                        aria-label={`Xóa ${r.name}`}
                        onClick={() => onDeleteRoutine(r.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-[#0B0F17]">
                  {r.exercises.map((re, idx) => {
                    const ex = exercisesById[re.exerciseId];
                    return (
                      <div key={`${re.exerciseId}-${idx}`} className="space-y-1 border-b border-slate-200/60 pb-2 last:border-0 last:pb-0 dark:border-slate-800/80">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-bold">
                            {idx + 1}. {ex?.nameVi ?? re.exerciseId}
                          </span>
                          <span className="shrink-0 font-semibold text-slate-500">
                            {re.targetSets}×{re.repRangeMin}-{re.repRangeMax} • {re.restSeconds}s
                          </span>
                        </div>
                        {ex && <MuscleImpactBadges exercise={ex} compact />}
                      </div>
                    );
                  })}
                </div>
              </div>

              <Button size="sm" onClick={() => onStartRoutine(r)}>
                <Play className="h-3.5 w-3.5 fill-current" /> Bắt đầu buổi này
              </Button>
            </Card>
          ))}
      </div>

      {/* Routine Editor Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? 'Chỉnh sửa giáo án' : 'Tạo giáo án mới'}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-500">Tên giáo án *</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Push ưu tiên ngực trên"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-500">Mô tả ngắn</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mục tiêu buổi tập..."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B0F17]"
              />
            </label>
          </div>

          <div className="flex gap-2">
            <select
              value={addExerciseId}
              onChange={(e) => setAddExerciseId(e.target.value)}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-[#0B0F17]"
            >
              {activeExercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.nameVi} ({ex.nameEn})
                </option>
              ))}
            </select>
            <Button
              variant="secondary"
              onClick={() => {
                if (!addExerciseId) return;
                setItems((prev) => [
                  ...prev,
                  {
                    exerciseId: addExerciseId,
                    targetSets: 3,
                    repRangeMin: 8,
                    repRangeMax: 12,
                    restSeconds: 90,
                  },
                ]);
              }}
            >
              <Plus className="h-4 w-4" /> Thêm bài
            </Button>
          </div>

          <div className="space-y-2">
            {items.map((item, idx) => (
              <div
                key={`${item.exerciseId}-${idx}`}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-[#232D3F] dark:bg-[#0B0F17]"
              >
                <span className="min-w-[140px] flex-1 font-bold">
                  {exercisesById[item.exerciseId]?.nameVi ?? item.exerciseId}
                </span>
                <label className="flex items-center gap-1">
                  <span>Sets</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={item.targetSets}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, targetSets: Math.max(1, Number(e.target.value) || 1) } : x
                        )
                      )
                    }
                    className="h-9 w-12 rounded-lg border border-slate-300 bg-white text-center font-bold dark:border-slate-700 dark:bg-[#131A26]"
                  />
                </label>
                <label className="flex items-center gap-1">
                  <span>Reps</span>
                  <input
                    type="number"
                    min={1}
                    value={item.repRangeMin}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, repRangeMin: Math.max(1, Number(e.target.value) || 6) } : x
                        )
                      )
                    }
                    className="h-9 w-12 rounded-lg border border-slate-300 bg-white text-center font-bold dark:border-slate-700 dark:bg-[#131A26]"
                  />
                  <span>-</span>
                  <input
                    type="number"
                    min={1}
                    value={item.repRangeMax}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, repRangeMax: Math.max(1, Number(e.target.value) || 12) } : x
                        )
                      )
                    }
                    className="h-9 w-12 rounded-lg border border-slate-300 bg-white text-center font-bold dark:border-slate-700 dark:bg-[#131A26]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditorOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSave} disabled={!name.trim() || items.length === 0}>
              Lưu giáo án
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
