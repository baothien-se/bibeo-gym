import type { WeightUnit } from './types';

export interface PlateSpec {
  weight: number;
  color: string;
  textColor: string;
  heightPct: number;
  thicknessPx: number;
}

export const KG_PLATES: PlateSpec[] = [
  { weight: 25, color: '#DC2626', textColor: '#FFFFFF', heightPct: 100, thicknessPx: 22 },
  { weight: 20, color: '#2563EB', textColor: '#FFFFFF', heightPct: 96, thicknessPx: 20 },
  { weight: 15, color: '#EAB308', textColor: '#0F172A', heightPct: 86, thicknessPx: 18 },
  { weight: 10, color: '#16A34A', textColor: '#FFFFFF', heightPct: 76, thicknessPx: 16 },
  { weight: 5, color: '#F8FAFC', textColor: '#0F172A', heightPct: 62, thicknessPx: 14 },
  { weight: 2.5, color: '#1E293B', textColor: '#F8FAFC', heightPct: 50, thicknessPx: 12 },
  { weight: 1.25, color: '#94A3B8', textColor: '#0F172A', heightPct: 40, thicknessPx: 10 },
];

export const LB_PLATES: PlateSpec[] = [
  { weight: 45, color: '#2563EB', textColor: '#FFFFFF', heightPct: 100, thicknessPx: 22 },
  { weight: 35, color: '#EAB308', textColor: '#0F172A', heightPct: 90, thicknessPx: 19 },
  { weight: 25, color: '#16A34A', textColor: '#FFFFFF', heightPct: 80, thicknessPx: 17 },
  { weight: 10, color: '#F8FAFC', textColor: '#0F172A', heightPct: 64, thicknessPx: 14 },
  { weight: 5, color: '#1E293B', textColor: '#F8FAFC', heightPct: 50, thicknessPx: 12 },
  { weight: 2.5, color: '#94A3B8', textColor: '#0F172A', heightPct: 40, thicknessPx: 10 },
];

export function getAvailablePlates(unit: WeightUnit): PlateSpec[] {
  return unit === 'lb' ? LB_PLATES : KG_PLATES;
}

export function getBarWeightPresets(unit: WeightUnit): { label: string; weight: number }[] {
  if (unit === 'lb') {
    return [
      { label: 'Thanh Olympic (45 lb)', weight: 45 },
      { label: 'Thanh nữ (35 lb)', weight: 35 },
      { label: 'Thanh ngắn (20 lb)', weight: 20 },
    ];
  }
  return [
    { label: 'Thanh Olympic (20 kg)', weight: 20 },
    { label: 'Thanh nữ (15 kg)', weight: 15 },
    { label: 'Thanh EZ / ngắn (10 kg)', weight: 10 },
  ];
}

export interface PlateCalculationResult {
  perSide: PlateSpec[];
  achievableTotal: number;
  remainder: number;
  barWeight: number;
}

export function calculatePlatesPerSide(
  targetTotal: number,
  barWeight: number,
  unit: WeightUnit
): PlateCalculationResult {
  const plates = getAvailablePlates(unit);
  if (!Number.isFinite(targetTotal) || targetTotal <= barWeight) {
    return {
      perSide: [],
      achievableTotal: barWeight,
      remainder: 0,
      barWeight,
    };
  }

  let remainingPerSide = (targetTotal - barWeight) / 2;
  const perSide: PlateSpec[] = [];

  for (const plate of plates) {
    while (remainingPerSide + 1e-6 >= plate.weight) {
      perSide.push(plate);
      remainingPerSide = Math.round((remainingPerSide - plate.weight) * 1000) / 1000;
    }
  }

  const perSideSum = perSide.reduce((sum, p) => sum + p.weight, 0);
  const achievableTotal = Math.round((barWeight + perSideSum * 2) * 100) / 100;
  const remainder = Math.max(0, Math.round((targetTotal - achievableTotal) * 100) / 100);

  return {
    perSide,
    achievableTotal,
    remainder,
    barWeight,
  };
}

export function calculateTotalFromPerSide(perSideWeights: number[], barWeight: number): number {
  const sideSum = perSideWeights.reduce((acc, w) => acc + w, 0);
  return Math.round((barWeight + sideSum * 2) * 100) / 100;
}
