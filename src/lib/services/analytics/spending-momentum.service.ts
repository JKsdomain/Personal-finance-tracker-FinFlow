import { fromMinorUnits } from '@/lib/utils/decimal';
import type { AnalyticsTransaction } from './preprocessing.service';

export type MomentumDirection = 'INCREASING' | 'STABLE' | 'DECREASING';

export interface CategoryMomentum {
  category: string;
  recent30dSpend: number;
  prior30dSpend: number;
  momentumPercentage: number | null;
  direction: MomentumDirection;
  absoluteDifference: number;
}

export interface SpendingMomentumResult {
  recent30dTotalExpense: number;
  prior30dTotalExpense: number;
  totalMomentumPercentage: number | null;
  totalDirection: MomentumDirection;
  recent30dDiscretionary: number;
  prior30dDiscretionary: number;
  discretionaryMomentumPercentage: number | null;
  discretionaryDirection: MomentumDirection;
  categoryMomentums: CategoryMomentum[];
  summaryText: string;
}

function classifyMomentum(pct: number | null): MomentumDirection {
  if (pct === null) return 'STABLE';
  if (pct > 5.0) return 'INCREASING';
  if (pct < -5.0) return 'DECREASING';
  return 'STABLE';
}

export const SpendingMomentumService = {
  /**
   * Evaluates spending velocity acceleration or deceleration over recent 30 days vs prior 30 days
   */
  calculateMomentum(
    transactions: AnalyticsTransaction[],
    discretionaryCategoryNames = new Set<string>()
  ): SpendingMomentumResult {
    const now = new Date();
    const recentStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const priorStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    let recentTotalMinor = 0;
    let priorTotalMinor = 0;
    let recentDiscretionaryMinor = 0;
    let priorDiscretionaryMinor = 0;

    const recentCatMinor = new Map<string, number>();
    const priorCatMinor = new Map<string, number>();

    for (const tx of transactions) {
      if (tx.type !== 'EXPENSE') continue;
      const txTime = tx.date.getTime();
      const cat = tx.category || 'Other Expense';
      const isDiscretionary = discretionaryCategoryNames.has(cat.toLowerCase());

      if (txTime >= recentStart.getTime() && txTime <= now.getTime()) {
        recentTotalMinor += tx.amount;
        if (isDiscretionary) recentDiscretionaryMinor += tx.amount;
        recentCatMinor.set(cat, (recentCatMinor.get(cat) || 0) + tx.amount);
      } else if (txTime >= priorStart.getTime() && txTime < recentStart.getTime()) {
        priorTotalMinor += tx.amount;
        if (isDiscretionary) priorDiscretionaryMinor += tx.amount;
        priorCatMinor.set(cat, (priorCatMinor.get(cat) || 0) + tx.amount);
      }
    }

    const recentTotal = fromMinorUnits(recentTotalMinor);
    const priorTotal = fromMinorUnits(priorTotalMinor);
    const recentDiscretionary = fromMinorUnits(recentDiscretionaryMinor);
    const priorDiscretionary = fromMinorUnits(priorDiscretionaryMinor);

    const totalMomentumPercentage =
      priorTotal > 0 ? Math.round(((recentTotal - priorTotal) / priorTotal) * 1000) / 10 : null;
    const totalDirection = classifyMomentum(totalMomentumPercentage);

    const discretionaryMomentumPercentage =
      priorDiscretionary > 0
        ? Math.round(((recentDiscretionary - priorDiscretionary) / priorDiscretionary) * 1000) / 10
        : null;
    const discretionaryDirection = classifyMomentum(discretionaryMomentumPercentage);

    // Build category momentums
    const allCats = new Set([...recentCatMinor.keys(), ...priorCatMinor.keys()]);
    const categoryMomentums: CategoryMomentum[] = [];

    for (const cat of allCats) {
      const rAmount = fromMinorUnits(recentCatMinor.get(cat) || 0);
      const pAmount = fromMinorUnits(priorCatMinor.get(cat) || 0);
      const pct = pAmount > 0 ? Math.round(((rAmount - pAmount) / pAmount) * 1000) / 10 : null;
      const direction = classifyMomentum(pct);
      const diff = Math.round((rAmount - pAmount) * 100) / 100;

      categoryMomentums.push({
        category: cat,
        recent30dSpend: rAmount,
        prior30dSpend: pAmount,
        momentumPercentage: pct,
        direction,
        absoluteDifference: diff,
      });
    }

    categoryMomentums.sort((a, b) => b.recent30dSpend - a.recent30dSpend);

    let summaryText = 'Spending velocity has remained consistent over the last 30 days.';
    if (totalDirection === 'INCREASING') {
      summaryText = `Recent 30-day spending accelerated by ${totalMomentumPercentage}% compared to the prior 30-day period.`;
    } else if (totalDirection === 'DECREASING') {
      summaryText = `Recent 30-day spending decelerated by ${Math.abs(totalMomentumPercentage!)}% compared to the prior 30-day period.`;
    }

    return {
      recent30dTotalExpense: recentTotal,
      prior30dTotalExpense: priorTotal,
      totalMomentumPercentage,
      totalDirection,
      recent30dDiscretionary: recentDiscretionary,
      prior30dDiscretionary: priorDiscretionary,
      discretionaryMomentumPercentage,
      discretionaryDirection,
      categoryMomentums,
      summaryText,
    };
  },
};
