import { describe, it, expect } from 'vitest';
import { MUSCLE_GROUPS, MUSCLE_LABELS_VI, EQUIPMENT_LABELS_VI } from './types';

describe('domain types constants', () => {
  it('defines exactly 10 muscle groups with Vietnamese labels', () => {
    expect(MUSCLE_GROUPS).toHaveLength(10);
    for (const m of MUSCLE_GROUPS) {
      expect(MUSCLE_LABELS_VI[m]).toBeTruthy();
    }
  });

  it('defines labels for all 6 equipment categories', () => {
    expect(Object.keys(EQUIPMENT_LABELS_VI)).toHaveLength(6);
  });
});
