import { formatDuration, countCompletedWorkingSets } from '../../domain/calculations';
import { getFunVolumeComparison, getLevelInfo } from '../../domain/gamificationEngine';
import type { Exercise, Workout } from '../../domain/types';

export function downloadWorkoutSharePng(
  workout: Workout,
  exercisesById: Record<string, Exercise>,
  totalXpAfter: number,
  displayName: string
): boolean {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, '#0B0F17');
    bg.addColorStop(1, '#111C2D');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle accent glow
    const glow = ctx.createRadialGradient(880, 200, 30, 880, 200, 420);
    glow.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
    glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, 1350);

    // Brand Header
    ctx.fillStyle = '#10B981';
    ctx.font = 'bold 34px Inter, system-ui, sans-serif';
    ctx.fillText('BIBEO GYM  •  WORKOUT RECEIPT', 72, 100);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 26px Inter, system-ui, sans-serif';
    const dateStr = new Date(workout.completedAt).toLocaleDateString('vi-VN', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    ctx.fillText(`${displayName}  •  ${dateStr}`, 72, 148);

    // Workout title
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 54px Inter, system-ui, sans-serif';
    ctx.fillText(workout.name.slice(0, 30), 72, 232);

    // 4 Stat cards
    const stats = [
      { label: 'THỜI LƯỢNG', value: formatDuration(workout.durationSeconds), color: '#38BDF8' },
      { label: 'TỔNG VOLUME', value: `${Math.round(workout.totalVolumeKg).toLocaleString('vi-VN')} kg`, color: '#10B981' },
      { label: 'WORKING SETS', value: String(countCompletedWorkingSets(workout.exercises)), color: '#F8FAFC' },
      { label: 'KỶ LỤC PR', value: `${workout.prCount} PR`, color: '#F59E0B' },
    ];

    stats.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 72 + col * 484;
      const y = 285 + row * 172;
      ctx.fillStyle = '#162032';
      ctx.strokeStyle = '#26344B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, 452, 146, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 22px Inter, system-ui, sans-serif';
      ctx.fillText(st.label, x + 32, y + 48);

      ctx.fillStyle = st.color;
      ctx.font = 'bold 48px Inter, system-ui, sans-serif';
      ctx.fillText(st.value, x + 32, y + 110);
    });

    // Fun comparison banner
    const fun = getFunVolumeComparison(workout.totalVolumeKg);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
    ctx.beginPath();
    ctx.roundRect(72, 650, 936, 120, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6EE7B7';
    ctx.font = 'bold 28px Inter, system-ui, sans-serif';
    ctx.fillText(fun.descriptionVi.slice(0, 66), 104, 720);

    // Top exercises summary
    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 28px Inter, system-ui, sans-serif';
    ctx.fillText('CHI TIẾT BÀI TẬP', 72, 832);

    workout.exercises.slice(0, 6).forEach((we, idx) => {
      const ex = exercisesById[we.exerciseId];
      const name = ex ? ex.nameVi : we.exerciseId;
      const done = we.sets.filter((s) => s.completed && s.type !== 'W');
      const topSet = done.reduce(
        (best, s) => (s.weightKg * s.reps > best.weightKg * best.reps ? s : best),
        { weightKg: 0, reps: 0 }
      );
      const y = 890 + idx * 54;
      ctx.fillStyle = '#F1F5F9';
      ctx.font = '600 26px Inter, system-ui, sans-serif';
      ctx.fillText(`• ${name.slice(0, 34)}`, 72, y);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 24px Inter, system-ui, sans-serif';
      ctx.fillText(
        `${done.length} set  •  Tốt nhất: ${topSet.weightKg}kg × ${topSet.reps}`,
        600,
        y
      );
    });

    // RPG footer
    const levelInfo = getLevelInfo(totalXpAfter);
    ctx.fillStyle = '#162032';
    ctx.beginPath();
    ctx.roundRect(72, 1210, 936, 86, 20);
    ctx.fill();

    ctx.fillStyle = '#F59E0B';
    ctx.font = 'bold 28px Inter, system-ui, sans-serif';
    ctx.fillText(
      `+${workout.xpEarned} XP  •  LV.${levelInfo.level} ${levelInfo.titleVi.toUpperCase()}`,
      104,
      1263
    );

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `bibeo-gym-${workout.completedAt.slice(0, 10)}.png`;
    a.click();
    return true;
  } catch {
    return false;
  }
}
