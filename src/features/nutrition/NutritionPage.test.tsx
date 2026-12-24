import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NutritionPage } from './NutritionPage';

describe('NutritionPage', () => {
  it('logs a Vietnamese gym food entry and increments hydration', () => {
    const onAddEntry = vi.fn();
    const onAddWater = vi.fn();

    render(
      <NutritionPage
        selectedDate="2026-12-24"
        onDateChange={() => {}}
        nutritionGoal={{
          mode: 'bulk',
          calories: 2500,
          protein: 150,
          carbs: 300,
          fat: 70,
          waterMl: 2500,
        }}
        nutritionLog={null}
        hydrationLog={null}
        customFoods={[]}
        onAddEntry={onAddEntry}
        onRemoveEntry={() => {}}
        onCopyYesterday={() => {}}
        onSaveCustomFood={() => {}}
        onUpdateGoal={() => {}}
        onAddWater={onAddWater}
      />
    );

    // Click +500ml water button
    fireEvent.click(screen.getByRole('button', { name: '+500ml' }));
    expect(onAddWater).toHaveBeenCalledWith('2026-12-24', 500);

    // Open breakfast food picker and pick Ức gà
    fireEvent.click(screen.getByRole('button', { name: 'Thêm món vào Bữa sáng' }));
    fireEvent.click(screen.getByText(/Ức gà luộc/i));
    expect(onAddEntry).toHaveBeenCalledTimes(1);
    expect(onAddEntry.mock.calls[0][1].protein).toBe(31);
  });
});
