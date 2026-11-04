import { describe, it, expect } from 'vitest';
import { budgetState, formatRoomTotal } from './budget';

describe('budgetState', () => {
  it('has no tone when no budget is set', () => {
    const s = budgetState(1840, 6, null);
    expect(s.ratio).toBeNull();
    expect(s.tone).toBe('none');
  });

  it('is ok below 90% of budget', () => {
    expect(budgetState(1800, 6, 2500).tone).toBe('ok');
    expect(budgetState(2250, 6, 2500).ratio).toBeCloseTo(0.9);
    expect(budgetState(2250, 6, 2500).tone).toBe('ok');
  });

  it('warns above 90% and when over budget', () => {
    expect(budgetState(2300, 6, 2500).tone).toBe('warn');
    expect(budgetState(3000, 6, 2500).tone).toBe('warn');
    expect(budgetState(3000, 6, 2500).ratio).toBeCloseTo(1.2);
  });

  it('treats a zero budget as unset', () => {
    expect(budgetState(500, 2, 0).tone).toBe('none');
  });
});

describe('formatRoomTotal', () => {
  it('formats total and plural item count', () => {
    expect(formatRoomTotal(1840, 6)).toBe('$1,840 · 6 items');
  });

  it('formats a single item', () => {
    expect(formatRoomTotal(9.99, 1)).toBe('$10 · 1 item');
  });

  it('formats a zero total', () => {
    expect(formatRoomTotal(0, 0)).toBe('$0 · 0 items');
  });
});
