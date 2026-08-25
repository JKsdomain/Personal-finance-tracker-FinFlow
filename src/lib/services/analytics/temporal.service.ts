import { fromMinorUnits } from '@/lib/utils/decimal';
import { Statistics } from '@/lib/utils/statistics';
import type { AnalyticsTransaction } from './preprocessing.service';

export interface TrendPoint {
  period: string; // 'YYYY-MM-DD' or 'YYYY-MM' or 'Week W'
  dateLabel: string;
  income: number;
  expenses: number;
  savings: number;
  savingsRate: number | null;
  netCashFlow: number;
  transactionCount: number;
  movingAverageExpenses: number | null;
}

export interface WeekdayWeekendAnalysis {
  weekdayTotal: number;
  weekendTotal: number;
  weekdayCount: number;
  weekendCount: number;
  weekdayAverageDaily: number;
  weekendAverageDaily: number;
  weekendSharePercentage: number;
  weekdayAverageTransaction: number;
  weekendAverageTransaction: number;
  mostActiveType: 'WEEKDAY' | 'WEEKEND' | 'BALANCED';
  summaryText: string;
}

export interface DayOfWeekPoint {
  dayName: string; // 'Monday', 'Tuesday', ...
  dayIndex: number; // 1=Mon, ..., 7=Sun
  totalSpending: number;
  transactionCount: number;
  averageTransaction: number;
  percentageOfSpending: number;
}

export interface PeriodComparisonResult {
  current: {
    income: number;
    expenses: number;
    savings: number;
    savingsRate: number | null;
    transactionCount: number;
  };
  previous: {
    income: number;
    expenses: number;
    savings: number;
    savingsRate: number | null;
    transactionCount: number;
  };
  changes: {
    income: number | null;
    expenses: number | null;
    savings: number | null;
    transactionCount: number | null;
  };
}

const DAY_ORDER = [
  { name: 'Monday', index: 1 },
  { name: 'Tuesday', index: 2 },
  { name: 'Wednesday', index: 3 },
  { name: 'Thursday', index: 4 },
  { name: 'Friday', index: 5 },
  { name: 'Saturday', index: 6 },
  { name: 'Sunday', index: 7 },
];

export const TemporalAnalyticsService = {
  /**
   * Compute aggregated time-series trends with moving averages
   */
  calculateTrends(
    transactions: AnalyticsTransaction[],
    startDate: Date,
    endDate: Date,
    requestedGranularity: 'auto' | 'daily' | 'weekly' | 'monthly' = 'auto'
  ): { trends: TrendPoint[]; granularity: 'daily' | 'weekly' | 'monthly' } {
    const days = Math.max(1, (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    let granularity: 'daily' | 'weekly' | 'monthly' = 'daily';
    if (requestedGranularity === 'auto') {
      if (days <= 31) granularity = 'daily';
      else if (days <= 180) granularity = 'weekly';
      else granularity = 'monthly';
    } else {
      granularity = requestedGranularity;
    }

    const groupMap = new Map<
      string,
      {
        period: string;
        dateLabel: string;
        income: number;
        expenses: number;
        count: number;
      }
    >();

    for (const tx of transactions) {
      let key = '';
      let label = '';

      if (granularity === 'daily') {
        key = tx.dateString;
        label = `${tx.day} ${tx.monthName}`;
      } else if (granularity === 'weekly') {
        key = `${tx.year}-W${String(tx.week).padStart(2, '0')}`;
        label = `Wk ${tx.week}, ${tx.monthName}`;
      } else {
        key = tx.month; // 'YYYY-MM'
        label = `${tx.monthName} ${tx.year}`;
      }

      if (!groupMap.has(key)) {
        groupMap.set(key, {
          period: key,
          dateLabel: label,
          income: 0,
          expenses: 0,
          count: 0,
        });
      }

      const entry = groupMap.get(key)!;
      entry.count += 1;
      if (tx.type === 'INCOME') {
        entry.income += tx.displayAmount;
      } else if (tx.type === 'EXPENSE') {
        entry.expenses += tx.displayAmount;
      }
    }

    const sortedKeys = Array.from(groupMap.keys()).sort();
    const rawTrendPoints = sortedKeys.map((k) => groupMap.get(k)!);

    // Calculate moving average for expenses
    const windowSize = granularity === 'daily' ? 7 : 3;
    const expenseValues = rawTrendPoints.map((p) => p.expenses);
    const movingAverages = Statistics.movingAverage(expenseValues, windowSize);

    const trends: TrendPoint[] = rawTrendPoints.map((p, idx) => {
      const income = Math.round(p.income * 100) / 100;
      const expenses = Math.round(p.expenses * 100) / 100;
      const savings = Math.round((income - expenses) * 100) / 100;
      const savingsRate =
        income > 0 ? Math.round(((income - expenses) / income) * 1000) / 10 : null;

      return {
        period: p.period,
        dateLabel: p.dateLabel,
        income,
        expenses,
        savings,
        savingsRate,
        netCashFlow: savings,
        transactionCount: p.count,
        movingAverageExpenses: movingAverages[idx],
      };
    });

    return { trends, granularity };
  },

  /**
   * Weekday vs Weekend comparative analysis
   */
  calculateWeekdayVsWeekend(
    transactions: AnalyticsTransaction[],
    startDate: Date,
    endDate: Date
  ): WeekdayWeekendAnalysis {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');

    const weekdayTxns = expenseTxns.filter((t) => !t.isWeekend);
    const weekendTxns = expenseTxns.filter((t) => t.isWeekend);

    const weekdayTotal = Math.round(weekdayTxns.reduce((sum, t) => sum + t.displayAmount, 0) * 100) / 100;
    const weekendTotal = Math.round(weekendTxns.reduce((sum, t) => sum + t.displayAmount, 0) * 100) / 100;
    const totalExpense = weekdayTotal + weekendTotal;

    // Count distinct weekday and weekend dates present in selected range
    const weekdayDaysSet = new Set(weekdayTxns.map((t) => t.dateString));
    const weekendDaysSet = new Set(weekendTxns.map((t) => t.dateString));

    const weekdayActiveDays = Math.max(1, weekdayDaysSet.size);
    const weekendActiveDays = Math.max(1, weekendDaysSet.size);

    const weekdayAverageDaily =
      weekdayDaysSet.size > 0 ? Math.round((weekdayTotal / weekdayActiveDays) * 100) / 100 : 0;
    const weekendAverageDaily =
      weekendDaysSet.size > 0 ? Math.round((weekendTotal / weekendActiveDays) * 100) / 100 : 0;

    const weekendSharePercentage =
      totalExpense > 0 ? Math.round((weekendTotal / totalExpense) * 1000) / 10 : 0;

    const weekdayAverageTransaction =
      weekdayTxns.length > 0 ? Math.round((weekdayTotal / weekdayTxns.length) * 100) / 100 : 0;
    const weekendAverageTransaction =
      weekendTxns.length > 0 ? Math.round((weekendTotal / weekendTxns.length) * 100) / 100 : 0;

    let mostActiveType: WeekdayWeekendAnalysis['mostActiveType'] = 'BALANCED';
    let summaryText = 'Spending is evenly distributed across weekdays and weekends.';

    if (totalExpense > 0) {
      if (weekendAverageDaily > weekdayAverageDaily * 1.25) {
        mostActiveType = 'WEEKEND';
        summaryText = `Daily spending on weekends averages ₹${weekendAverageDaily.toLocaleString('en-IN')}, higher than weekday daily average of ₹${weekdayAverageDaily.toLocaleString('en-IN')}.`;
      } else if (weekdayAverageDaily > weekendAverageDaily * 1.25) {
        mostActiveType = 'WEEKDAY';
        summaryText = `Daily spending on weekdays averages ₹${weekdayAverageDaily.toLocaleString('en-IN')}, higher than weekend daily average of ₹${weekendAverageDaily.toLocaleString('en-IN')}.`;
      } else {
        summaryText = `Weekend spending represents ${weekendSharePercentage}% of total expenses (₹${weekendAverageDaily.toLocaleString('en-IN')}/day vs ₹${weekdayAverageDaily.toLocaleString('en-IN')}/day weekdays).`;
      }
    }

    return {
      weekdayTotal,
      weekendTotal,
      weekdayCount: weekdayTxns.length,
      weekendCount: weekendTxns.length,
      weekdayAverageDaily,
      weekendAverageDaily,
      weekendSharePercentage,
      weekdayAverageTransaction,
      weekendAverageTransaction,
      mostActiveType,
      summaryText,
    };
  },

  /**
   * Day of Week (Monday to Sunday) spending distribution
   */
  calculateDayOfWeekDistribution(transactions: AnalyticsTransaction[]): DayOfWeekPoint[] {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    const totalExpense = expenseTxns.reduce((sum, t) => sum + t.displayAmount, 0);

    const dayMap = new Map<number, { total: number; count: number }>();
    for (const d of DAY_ORDER) {
      dayMap.set(d.index, { total: 0, count: 0 });
    }

    for (const tx of expenseTxns) {
      const idx = tx.isoWeekday; // 1=Mon..7=Sun
      const current = dayMap.get(idx) || { total: 0, count: 0 };
      current.total += tx.displayAmount;
      current.count += 1;
      dayMap.set(idx, current);
    }

    return DAY_ORDER.map((d) => {
      const data = dayMap.get(d.index)!;
      const total = Math.round(data.total * 100) / 100;
      const avg = data.count > 0 ? Math.round((total / data.count) * 100) / 100 : 0;
      const percentage = totalExpense > 0 ? Math.round((total / totalExpense) * 1000) / 10 : 0;

      return {
        dayName: d.name,
        dayIndex: d.index,
        totalSpending: total,
        transactionCount: data.count,
        averageTransaction: avg,
        percentageOfSpending: percentage,
      };
    });
  },

  /**
   * Period-over-period comparison against prior equivalent duration
   */
  calculateComparison(
    currentTransactions: AnalyticsTransaction[],
    previousTransactions: AnalyticsTransaction[]
  ): PeriodComparisonResult {
    const calc = (txns: AnalyticsTransaction[]) => {
      const incomeTxns = txns.filter((t) => t.type === 'INCOME');
      const expenseTxns = txns.filter((t) => t.type === 'EXPENSE');
      const income = fromMinorUnits(incomeTxns.reduce((sum, t) => sum + t.amount, 0));
      const expenses = fromMinorUnits(expenseTxns.reduce((sum, t) => sum + t.amount, 0));
      const savings = income - expenses;
      const savingsRate = income > 0 ? Math.round((savings / income) * 1000) / 10 : null;

      return {
        income: Math.round(income * 100) / 100,
        expenses: Math.round(expenses * 100) / 100,
        savings: Math.round(savings * 100) / 100,
        savingsRate,
        transactionCount: txns.length,
      };
    };

    const current = calc(currentTransactions);
    const previous = calc(previousTransactions);

    return {
      current,
      previous,
      changes: {
        income: Statistics.percentageChange(current.income, previous.income),
        expenses: Statistics.percentageChange(current.expenses, previous.expenses),
        savings: Statistics.percentageChange(current.savings, previous.savings),
        transactionCount: Statistics.percentageChange(current.transactionCount, previous.transactionCount),
      },
    };
  },
};
