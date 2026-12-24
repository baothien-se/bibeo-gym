import { useEffect, useState } from 'react';
import { RotateCcw, Plus, Minus } from 'lucide-react';
import {
  calculatePlatesPerSide,
  calculateTotalFromPerSide,
  getAvailablePlates,
  getBarWeightPresets,
  type PlateSpec,
} from '../../domain/plateCalculator';
import type { WeightUnit } from '../../domain/types';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

interface PlateCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  unit: WeightUnit;
  initialWeight?: number; // in current display unit
  onApplyWeight?: (totalInDisplayUnit: number) => void;
}

export function PlateCalculatorModal({
  open,
  onClose,
  unit,
  initialWeight,
  onApplyWeight,
}: PlateCalculatorModalProps) {
  const presets = getBarWeightPresets(unit);
  const availablePlates = getAvailablePlates(unit);
  const defaultBar = presets[0].weight;

  const [barWeight, setBarWeight] = useState<number>(defaultBar);
  const [mode, setMode] = useState<'target' | 'tap'>('target');
  const [targetInput, setTargetInput] = useState<string>(
    String(initialWeight && initialWeight > 0 ? initialWeight : unit === 'lb' ? 135 : 60)
  );
  const [manualPlates, setManualPlates] = useState<PlateSpec[]>([]);

  useEffect(() => {
    setBarWeight(getBarWeightPresets(unit)[0].weight);
    setManualPlates([]);
    if (initialWeight && initialWeight > 0) {
      setTargetInput(String(Math.round(initialWeight * 10) / 10));
      setMode('target');
    }
  }, [unit, initialWeight, open]);

  const numericTarget = Number.parseFloat(targetInput) || 0;
  const calc = calculatePlatesPerSide(numericTarget, barWeight, unit);

  const activePlates = mode === 'target' ? calc.perSide : manualPlates;
  const activeTotal =
    mode === 'target'
      ? calc.achievableTotal
      : calculateTotalFromPerSide(
          manualPlates.map((p) => p.weight),
          barWeight
        );

  const addPlate = (plate: PlateSpec) => {
    setMode('tap');
    setManualPlates((prev) => [...prev, plate].sort((a, b) => b.weight - a.weight));
  };

  const removePlateAt = (idx: number) => {
    setMode('tap');
    setManualPlates((prev) => prev.filter((_, i) => i !== idx));
  };

  const groupedSummary = activePlates.reduce<Record<string, number>>((acc, p) => {
    const k = String(p.weight);
    acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Thanh đòn & Đĩa tạ 2D chuẩn thi đấu"
      subtitle="Nhập tổng tạ để xem đĩa cần lắp mỗi bên hoặc chạm thẳng vào từng đĩa để tính tổng"
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Bar weight selector */}
        <div className="flex flex-wrap items-center gap-2">
          {presets.map((p) => (
            <button
              key={p.weight}
              type="button"
              onClick={() => setBarWeight(p.weight)}
              className={`min-h-[38px] rounded-xl border px-3 text-xs font-semibold transition cursor-pointer ${
                barWeight === p.weight
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Target input + total readout */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Tổng mức tạ mục tiêu ({unit})
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                aria-label="Giảm tạ"
                onClick={() => {
                  setMode('target');
                  const step = unit === 'lb' ? 5 : 2.5;
                  setTargetInput(String(Math.max(barWeight, (Number(targetInput) || barWeight) - step)));
                }}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <input
                type="number"
                inputMode="decimal"
                aria-label="Tổng mức tạ mục tiêu"
                value={mode === 'target' ? targetInput : String(activeTotal)}
                onChange={(e) => {
                  setMode('target');
                  setTargetInput(e.target.value);
                }}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-center text-lg font-bold text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
              />
              <Button
                variant="secondary"
                size="sm"
                aria-label="Tăng tạ"
                onClick={() => {
                  setMode('target');
                  const step = unit === 'lb' ? 5 : 2.5;
                  setTargetInput(String((Number(targetInput) || barWeight) + step));
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </label>

          <div className="flex flex-col justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Tổng tải thực tế (Thanh + 2 bên)
            </span>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {activeTotal} {unit}
              </span>
              {mode === 'target' && calc.remainder > 0 && (
                <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                  (lệch {calc.remainder} {unit})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 2D Barbell Visual */}
        <div className="rounded-2xl border border-slate-200 bg-slate-100 p-4 dark:border-[#232D3F] dark:bg-[#0B0F17]">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Mô phỏng thanh đòn (chạm vào đĩa đã lắp để tháo)</span>
            <span>Mỗi bên: {((activeTotal - barWeight) / 2).toFixed(2).replace(/\.00$/, '')} {unit}</span>
          </div>

          <div className="relative flex h-40 items-center justify-center overflow-x-auto py-2">
            {/* Left Sleeve + Plates (mirrored) */}
            <div className="flex items-center">
              <div className="h-3 w-6 rounded-l bg-slate-400 dark:bg-slate-500" />
              <div className="flex flex-row-reverse items-center gap-0.5">
                {activePlates.map((plate, i) => (
                  <button
                    key={`l-${i}`}
                    type="button"
                    onClick={() => removePlateAt(i)}
                    title={`Bỏ đĩa ${plate.weight}${unit}`}
                    style={{
                      backgroundColor: plate.color,
                      color: plate.textColor,
                      height: `${Math.round(plate.heightPct * 1.1)}px`,
                      width: `${Math.max(18, plate.thicknessPx)}px`,
                    }}
                    className="flex items-center justify-center rounded border border-black/25 text-[10px] font-extrabold shadow-sm transition hover:scale-105 cursor-pointer"
                  >
                    <span className="-rotate-90 whitespace-nowrap">{plate.weight}</span>
                  </button>
                ))}
              </div>
              {/* Left Collar */}
              <div className="h-8 w-2.5 rounded-xs bg-slate-500 dark:bg-slate-400" />
            </div>

            {/* Bar Shaft */}
            <div className="relative flex h-3.5 w-24 shrink-0 items-center justify-center bg-gradient-to-b from-slate-300 via-slate-400 to-slate-500 sm:w-36">
              <span className="rounded bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {barWeight}{unit}
              </span>
            </div>

            {/* Right Collar + Plates + Sleeve */}
            <div className="flex items-center">
              <div className="h-8 w-2.5 rounded-xs bg-slate-500 dark:bg-slate-400" />
              <div className="flex items-center gap-0.5">
                {activePlates.map((plate, i) => (
                  <button
                    key={`r-${i}`}
                    type="button"
                    onClick={() => removePlateAt(i)}
                    title={`Bỏ đĩa ${plate.weight}${unit}`}
                    style={{
                      backgroundColor: plate.color,
                      color: plate.textColor,
                      height: `${Math.round(plate.heightPct * 1.1)}px`,
                      width: `${Math.max(18, plate.thicknessPx)}px`,
                    }}
                    className="flex items-center justify-center rounded border border-black/25 text-[10px] font-extrabold shadow-sm transition hover:scale-105 cursor-pointer"
                  >
                    <span className="-rotate-90 whitespace-nowrap">{plate.weight}</span>
                  </button>
                ))}
              </div>
              <div className="h-3 w-6 rounded-r bg-slate-400 dark:bg-slate-500" />
            </div>
          </div>

          {/* Per-side text summary */}
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
            {Object.keys(groupedSummary).length === 0 ? (
              <span className="text-slate-500 dark:text-slate-400">Chỉ có thanh đòn trống</span>
            ) : (
              Object.entries(groupedSummary).map(([w, count]) => (
                <span
                  key={w}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {count} × {w} {unit} / bên
                </span>
              ))
            )}
          </div>
        </div>

        {/* Interactive Plate Rack */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Chạm đĩa để lắp thêm vào mỗi bên
            </span>
            <button
              type="button"
              onClick={() => {
                setMode('tap');
                setManualPlates([]);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-500 dark:text-slate-400 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Tháo hết đĩa
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {availablePlates.map((plate) => (
              <button
                key={plate.weight}
                type="button"
                onClick={() => addPlate(plate)}
                style={{ backgroundColor: plate.color, color: plate.textColor }}
                className="flex min-h-[44px] flex-col items-center justify-center rounded-xl border border-black/20 font-extrabold shadow-xs transition hover:brightness-110 active:scale-95 cursor-pointer"
              >
                <span className="text-sm">+{plate.weight}</span>
                <span className="text-[10px] opacity-80">{unit}</span>
              </button>
            ))}
          </div>
        </div>

        {onApplyWeight && (
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>
              Đóng
            </Button>
            <Button
              onClick={() => {
                onApplyWeight(activeTotal);
                onClose();
              }}
            >
              Áp dụng {activeTotal} {unit} vào set
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
