/** Live room budget math for the Studio gauge. Pure — no React. */

export type BudgetTone = 'none' | 'ok' | 'warn';

export interface BudgetState {
  /** Sum of placed product prices. */
  total: number;
  /** Number of placed products. */
  count: number;
  /** Set target spend, or null when no budget is set. */
  budget: number | null;
  /** total / budget when a budget is set, else null. */
  ratio: number | null;
  /**
   * 'warn' once spend passes 90% of the budget (including over-budget),
   * 'ok' below that, 'none' when no budget is set.
   */
  tone: BudgetTone;
}

export function budgetState(total: number, count: number, budget: number | null): BudgetState {
  const ratio = budget && budget > 0 ? total / budget : null;
  const tone: BudgetTone = ratio === null ? 'none' : ratio > 0.9 ? 'warn' : 'ok';
  return { total, count, budget, ratio, tone };
}

/** "$1,840 · 6 items" style summary line. */
export function formatRoomTotal(total: number, count: number): string {
  const money = `$${Math.round(total).toLocaleString('en-US')}`;
  return `${money} · ${count} ${count === 1 ? 'item' : 'items'}`;
}
