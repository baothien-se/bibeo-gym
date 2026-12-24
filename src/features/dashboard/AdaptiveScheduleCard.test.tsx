import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AdaptiveScheduleCard } from './AdaptiveScheduleCard';
import { SEED_EXERCISES, SEED_ROUTINES } from '../../data/seed';
import type { WeeklySchedule } from '../../domain/types';

describe('AdaptiveScheduleCard', () => {
  it('opens adaptive missed-day preview and applies recalculated weekly plan', () => {
    const exercisesById = Object.fromEntries(SEED_EXERCISES.map((e) => [e.id, e]));
    const routinesById = Object.fromEntries(SEED_ROUTINES.map((r) => [r.id, r]));

    // Monday Dec 21, 2026 -> day index 0
    const monday = new Date(2026, 11, 21, 10, 0, 0);
    const schedule: WeeklySchedule = {
      id: 'default-schedule',
      updatedAt: '2026-12-20T00:00:00Z',
      days: {
        0: 'rt-ppl-push',
        1: 'rt-ppl-pull',
        2: 'rt-ppl-legs',
        3: null,
        4: 'rt-upper-a',
        5: 'rt-lower-a',
        6: null,
      },
    };

    const onApplyPlan = vi.fn();

    render(
      <AdaptiveScheduleCard
        schedule={schedule}
        routinesById={routinesById}
        exercisesById={exercisesById}
        allWorkouts={[]}
        workoutsInCurrentWeek={[]}
        unit="kg"
        streakShields={1}
        now={monday}
        onStartDayWorkout={() => {}}
        onApplyPlan={onApplyPlan}
        onRevertPlan={() => {}}
        onUseStreakShield={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Hôm nay bận \/ Nghỉ 1 ngày/i }));
    expect(screen.getByText(/Kế hoạch điều phối lịch bù thông minh/i)).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Áp dụng cho tuần này/i }));
    expect(onApplyPlan).toHaveBeenCalledTimes(1);
    expect(onApplyPlan.mock.calls[0][0].strategy).toBe('shift');
  });

  it('allows inspecting future day workouts with primary and secondary muscles', () => {
    const exercisesById = Object.fromEntries(SEED_EXERCISES.map((e) => [e.id, e]));
    const routinesById = Object.fromEntries(SEED_ROUTINES.map((r) => [r.id, r]));
    const monday = new Date(2026, 11, 21, 10, 0, 0);
    const schedule: WeeklySchedule = {
      id: 'default-schedule',
      updatedAt: '2026-12-20T00:00:00Z',
      days: {
        0: 'rt-ppl-push',
        1: 'rt-ppl-pull',
        2: 'rt-ppl-legs',
        3: null,
        4: 'rt-upper-a',
        5: 'rt-lower-a',
        6: null,
      },
    };

    render(
      <AdaptiveScheduleCard
        schedule={schedule}
        routinesById={routinesById}
        exercisesById={exercisesById}
        allWorkouts={[]}
        workoutsInCurrentWeek={[]}
        unit="kg"
        streakShields={1}
        now={monday}
        onStartDayWorkout={() => {}}
        onApplyPlan={() => {}}
        onRevertPlan={() => {}}
        onUseStreakShield={() => {}}
      />
    );

    // Click upcoming Friday (T6 — 25/12)
    fireEvent.click(screen.getByTitle(/Thứ 6/i));
    expect(screen.getByText(/Upper Body/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Cơ chính:/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Cơ phụ:/i).length).toBeGreaterThan(0);
  });
});
