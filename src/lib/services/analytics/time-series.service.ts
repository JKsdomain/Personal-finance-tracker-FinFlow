import { fromMinorUnits } from '@/lib/utils/decimal';
import type { AnalyticsTransaction } from './preprocessing.service';

export type TimeSeriesGranularity = 'daily' | 'weekly' | 'monthly';

export interface TimeSeriesPoint {
  periodKey: string; // 'YYYY-MM-DD' | 'YYYY-Www' | 'YYYY-MM'
  label: string;
  startDate: string;
  endDate: string;
  income: number;
  expenses: number;
  netCashFlow: number;
  savingsRate: number | null; // percentage (0-100 or negative if expense > income)
  transactionCount: number;
  incomeCount: number;
  expenseCount: number;
  averageTransactionAmount: number;
}

export interface TimeSeriesResult {
  granularity: TimeSeriesGranularity;
  points: TimeSeriesPoint[];
  totalPeriods: number;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  averageSavingsRate: number | null;
  activePeriodsCount: number;
}

function formatDateISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getYearMonthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function getWeekKey(d: Date): string {
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNr = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = target.getTime();
  target.setUTCMonth(0, 1);
  if (target.getUTCDay() !== 4) {
    target.setUTCMonth(0, 1 + ((4 - target.getUTCDay() + 7) % 7));
  }
  const weekNr = 1 + Math.ceil((firstThursday - target.getTime()) / 604800000);
  return `${d.getUTCFullYear()}-W${String(weekNr).padStart(2, '0')}`;
}

export const TimeSeriesService = {
  /**
   * Generates continuous time-series with zero-filled gaps for missing periods
   */
  generateTimeSeries(
    transactions: AnalyticsTransaction[],
    startDate: Date,
    endDate: Date,
    granularity: TimeSeriesGranularity = 'daily'
  ): TimeSeriesResult {
    // 1. Generate all expected period buckets from startDate to endDate
    const bucketMap = new Map<string, TimeSeriesPoint>();
    const current = new Date(startDate);

    if (granularity === 'daily') {
      while (current <= endDate) {
        const key = formatDateISO(current);
        const label = current.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        });

        bucketMap.set(key, {
          periodKey: key,
          label,
          startDate: key,
          endDate: key,
          income: 0,
          expenses: 0,
          netCashFlow: 0,
          savingsRate: null,
          transactionCount: 0,
          incomeCount: 0,
          expenseCount: 0,
          averageTransactionAmount: 0,
        });

        current.setUTCDate(current.getUTCDate() + 1);
      }
    } else if (granularity === 'weekly') {
      while (current <= endDate) {
        const key = getWeekKey(current);
        if (!bucketMap.has(key)) {
          const weekStart = new Date(current);
          const weekEnd = new Date(current);
          weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);

          bucketMap.set(key, {
            periodKey: key,
            label: `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`,
            startDate: formatDateISO(weekStart),
            endDate: formatDateISO(weekEnd),
            income: 0,
            expenses: 0,
            netCashFlow: 0,
            savingsRate: null,
            transactionCount: 0,
            incomeCount: 0,
            expenseCount: 0,
            averageTransactionAmount: 0,
          });
        }
        current.setUTCDate(current.getUTCDate() + 7);
      }
    } else if (granularity === 'monthly') {
      const iter = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1));
      while (iter <= endDate) {
        const key = getYearMonthKey(iter);
        const label = iter.toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC',
        });

        const monthStart = new Date(Date.UTC(iter.getUTCFullYear(), iter.getUTCMonth(), 1));
        const monthEnd = new Date(Date.UTC(iter.getUTCFullYear(), iter.getUTCMonth() + 1, 0));

        bucketMap.set(key, {
          periodKey: key,
          label,
          startDate: formatDateISO(monthStart),
          endDate: formatDateISO(monthEnd),
          income: 0,
          expenses: 0,
          netCashFlow: 0,
          savingsRate: null,
          transactionCount: 0,
          incomeCount: 0,
          expenseCount: 0,
          averageTransactionAmount: 0,
        });

        iter.setUTCMonth(iter.getUTCMonth() + 1);
      }
    }

    // 2. Aggregate transactions into buckets
    let totalIncomeMinor = 0;
    let totalExpensesMinor = 0;

    for (const tx of transactions) {
      if (tx.type === 'TRANSFER') continue;

      let key = '';
      if (granularity === 'daily') key = formatDateISO(tx.date);
      else if (granularity === 'weekly') key = getWeekKey(tx.date);
      else if (granularity === 'monthly') key = getYearMonthKey(tx.date);

      let point = bucketMap.get(key);
      if (!point) {
        // Fallback for edge cases outside initial range
        point = {
          periodKey: key,
          label: key,
          startDate: formatDateISO(tx.date),
          endDate: formatDateISO(tx.date),
          income: 0,
          expenses: 0,
          netCashFlow: 0,
          savingsRate: null,
          transactionCount: 0,
          incomeCount: 0,
          expenseCount: 0,
          averageTransactionAmount: 0,
        };
        bucketMap.set(key, point);
      }

      if (tx.type === 'INCOME') {
        point.income += fromMinorUnits(tx.amount);
        point.incomeCount += 1;
        totalIncomeMinor += tx.amount;
      } else if (tx.type === 'EXPENSE') {
        point.expenses += fromMinorUnits(tx.amount);
        point.expenseCount += 1;
        totalExpensesMinor += tx.amount;
      }

      point.transactionCount += 1;
    }

    // 3. Compute derived metrics per point
    let activePeriodsCount = 0;
    const points: TimeSeriesPoint[] = [];

    for (const p of bucketMap.values()) {
      p.income = Math.round(p.income * 100) / 100;
      p.expenses = Math.round(p.expenses * 100) / 100;
      p.netCashFlow = Math.round((p.income - p.expenses) * 100) / 100;

      if (p.income > 0) {
        p.savingsRate = Math.round(((p.income - p.expenses) / p.income) * 1000) / 10;
      } else if (p.expenses > 0) {
        p.savingsRate = -100;
      } else {
        p.savingsRate = null;
      }

      const totalFlow = p.income + p.expenses;
      p.averageTransactionAmount =
        p.transactionCount > 0 ? Math.round((totalFlow / p.transactionCount) * 100) / 100 : 0;

      if (p.transactionCount > 0) {
        activePeriodsCount++;
      }

      points.push(p);
    }

    // Sort chronologically
    points.sort((a, b) => a.periodKey.localeCompare(b.periodKey));

    const totalIncome = fromMinorUnits(totalIncomeMinor);
    const totalExpenses = fromMinorUnits(totalExpensesMinor);
    const netCashFlow = Math.round((totalIncome - totalExpenses) * 100) / 100;
    const averageSavingsRate =
      totalIncome > 0
        ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 1000) / 10
        : null;

    return {
      granularity,
      points,
      totalPeriods: points.length,
      totalIncome,
      totalExpenses,
      netCashFlow,
      averageSavingsRate,
      activePeriodsCount,
    };
  },
};
