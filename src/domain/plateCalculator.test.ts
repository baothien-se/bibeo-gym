import { describe, it, expect } from 'vitest';
import { calculatePlatesPerSide, calculateTotalFromPerSide, getAvailablePlates } from './plateCalculator';

describe('plateCalculator', () => {
  it('computes IPF kg plates per side for 100kg on 20kg bar', () => {
    const res = calculatePlatesPerSide(100, 20, 'kg');
    expect(res.perSide.map((p) => p.weight)).toEqual([25, 15]);
    expect(res.achievableTotal).toBe(100);
    expect(res.remainder).toBe(0);
  });

  it('computes lb plates per side for 225lb on 45lb bar', () => {
    const res = calculatePlatesPerSide(225, 45, 'lb');
    expect(res.perSide.map((p) => p.weight)).toEqual([45, 45]);
    expect(res.achievableTotal).toBe(225);
    expect(res.remainder).toBe(0);
  });

  it('reports remainder when target weight cannot be matched exactly', () => {
    const res = calculatePlatesPerSide(61, 20, 'kg');
    expect(res.achievableTotal).toBe(60);
    expect(res.remainder).toBe(1);
  });

  it('handles target <= barWeight safely with empty plates', () => {
    const res = calculatePlatesPerSide(15, 20, 'kg');
    expect(res.perSide).toEqual([]);
    expect(res.achievableTotal).toBe(20);
  });

  it('sums per-side plates cleanly back to total weight', () => {
    expect(calculateTotalFromPerSide([20, 10, 2.5], 20)).toBe(85);
    expect(getAvailablePlates('kg').length).toBeGreaterThanOrEqual(7);
  });
});
