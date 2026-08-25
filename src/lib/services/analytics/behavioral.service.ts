import { Statistics, type Quartiles, type DistributionBucket } from '@/lib/utils/statistics';
import type { AnalyticsTransaction } from './preprocessing.service';

export interface StatisticalDistribution {
  count: number;
  mean: number;
  median: number;
  mode: number | null;
  variance: number;
  standardDeviation: number;
  minimum: number;
  maximum: number;
  range: number;
  quartiles: Quartiles;
  percentiles: {
    p25: number;
    p50: number;
    p75: number;
    p90: number;
    p95: number;
    p99: number;
  };
  histogram: DistributionBucket[];
}

export interface PotentialRecurringPattern {
  id: string;
  description: string;
  category: string;
  amount: number;
  occurrences: number;
  estimatedIntervalDays: number;
  estimatedCadence: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'IRREGULAR';
  accountName: string;
  lastDate: string;
  confidenceScore: number; // 0 to 1
  label: string;
}

export interface PaymentMethodAnalytics {
  paymentMethod: string;
  totalSpending: number;
  transactionCount: number;
  averageTransaction: number;
  percentageOfSpending: number;
}

export interface AccountAnalyticsSummary {
  accountId: string;
  accountName: string;
  totalIncome: number;
  totalExpenses: number;
  netFlow: number;
  transactionCount: number;
  expensePercentage: number;
}

export interface BehavioralProfile {
  mostActiveDay: string;
  highestSpendingDay: string;
  highestSpendingCategory: string;
  mostFrequentCategory: string;
  averageExpenseSize: number;
  weekendSpendingShare: number;
  activeSpendingDaysRatio: number;
  dailyTransactionVelocity: number;
  largestTransactionShare: number;
  summaryBullets: string[];
}

export interface BehavioralFeatures {
  averageDailySpend: number;
  medianTransactionAmount: number;
  averageTransactionAmount: number;
  transactionFrequencyPerDay: number;
  weekendSpendingShare: number;
  categoryConcentrationTop3: number;
  largestExpenseAmount: number;
  potentialRecurringCount: number;
  standardDeviation: number;
  p90ExpenseAmount: number;
}

export const BehavioralAnalyticsService = {
  /**
   * Compute comprehensive transaction size statistical distribution
   */
  calculateDistribution(transactions: AnalyticsTransaction[]): StatisticalDistribution {
    const expenseAmounts = transactions
      .filter((t) => t.type === 'EXPENSE')
      .map((t) => t.displayAmount);

    if (expenseAmounts.length === 0) {
      return {
        count: 0,
        mean: 0,
        median: 0,
        mode: null,
        variance: 0,
        standardDeviation: 0,
        minimum: 0,
        maximum: 0,
        range: 0,
        quartiles: { q1: 0, q2: 0, q3: 0, iqr: 0 },
        percentiles: { p25: 0, p50: 0, p75: 0, p90: 0, p95: 0, p99: 0 },
        histogram: [],
      };
    }

    const count = expenseAmounts.length;
    const mean = Math.round(Statistics.mean(expenseAmounts) * 100) / 100;
    const median = Math.round(Statistics.median(expenseAmounts) * 100) / 100;
    const mode = Statistics.mode(expenseAmounts);
    const variance = Math.round(Statistics.variance(expenseAmounts, count > 1) * 100) / 100;
    const standardDeviation = Math.round(Statistics.standardDeviation(expenseAmounts, count > 1) * 100) / 100;
    const minimum = Math.min(...expenseAmounts);
    const maximum = Math.max(...expenseAmounts);
    const range = Math.round((maximum - minimum) * 100) / 100;
    const quartiles = Statistics.quartiles(expenseAmounts);

    const percentiles = {
      p25: Math.round(Statistics.percentile(expenseAmounts, 25) * 100) / 100,
      p50: Math.round(Statistics.percentile(expenseAmounts, 50) * 100) / 100,
      p75: Math.round(Statistics.percentile(expenseAmounts, 75) * 100) / 100,
      p90: Math.round(Statistics.percentile(expenseAmounts, 90) * 100) / 100,
      p95: Math.round(Statistics.percentile(expenseAmounts, 95) * 100) / 100,
      p99: Math.round(Statistics.percentile(expenseAmounts, 99) * 100) / 100,
    };

    const histogram = Statistics.distributionBuckets(expenseAmounts, 5);

    return {
      count,
      mean,
      median,
      mode,
      variance,
      standardDeviation,
      minimum,
      maximum,
      range,
      quartiles: {
        q1: Math.round(quartiles.q1 * 100) / 100,
        q2: Math.round(quartiles.q2 * 100) / 100,
        q3: Math.round(quartiles.q3 * 100) / 100,
        iqr: Math.round(quartiles.iqr * 100) / 100,
      },
      percentiles,
      histogram,
    };
  },

  /**
   * Heuristic potential recurring transaction pattern detector
   */
  detectRecurringPatterns(transactions: AnalyticsTransaction[]): PotentialRecurringPattern[] {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    if (expenseTxns.length < 2) return [];

    // Group by simplified signature: category + amount (within 2% tolerance) + account
    const groups = new Map<string, AnalyticsTransaction[]>();

    for (const tx of expenseTxns) {
      // Group key using rounded amount to catch fixed recurring bills
      const key = `${tx.accountId}_${tx.category}_${Math.round(tx.displayAmount)}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(tx);
    }

    const recurring: PotentialRecurringPattern[] = [];

    for (const [key, txList] of groups.entries()) {
      if (txList.length < 2) continue;

      // Sort by timestamp
      txList.sort((a, b) => a.timestamp - b.timestamp);

      // Compute intervals between consecutive occurrences
      const intervalsDays: number[] = [];
      for (let i = 1; i < txList.length; i++) {
        const diffMs = txList[i].timestamp - txList[i - 1].timestamp;
        const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
        if (diffDays > 0) intervalsDays.push(diffDays);
      }

      if (intervalsDays.length === 0) continue;

      const avgInterval = Statistics.mean(intervalsDays);
      let cadence: PotentialRecurringPattern['estimatedCadence'] = 'IRREGULAR';
      let confidence = 0.5;

      if (avgInterval >= 25 && avgInterval <= 35) {
        cadence = 'MONTHLY';
        confidence = 0.9;
      } else if (avgInterval >= 6 && avgInterval <= 8) {
        cadence = 'WEEKLY';
        confidence = 0.85;
      } else if (avgInterval >= 12 && avgInterval <= 16) {
        cadence = 'BIWEEKLY';
        confidence = 0.8;
      }

      const sample = txList[txList.length - 1];
      recurring.push({
        id: `rec-${key}`,
        description: sample.description,
        category: sample.category,
        amount: sample.displayAmount,
        occurrences: txList.length,
        estimatedIntervalDays: Math.round(avgInterval),
        estimatedCadence: cadence,
        accountName: sample.accountName,
        lastDate: sample.dateString,
        confidenceScore: confidence,
        label: `Potential recurring pattern (~every ${Math.round(avgInterval)} days)`,
      });
    }

    return recurring.sort((a, b) => b.occurrences - a.occurrences);
  },

  /**
   * Payment method spending distribution
   */
  calculatePaymentMethods(transactions: AnalyticsTransaction[]): PaymentMethodAnalytics[] {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    const totalExpense = expenseTxns.reduce((sum, t) => sum + t.displayAmount, 0);

    const map = new Map<string, { total: number; count: number }>();

    for (const tx of expenseTxns) {
      const pm = tx.paymentMethod || 'OTHER';
      const current = map.get(pm) || { total: 0, count: 0 };
      current.total += tx.displayAmount;
      current.count += 1;
      map.set(pm, current);
    }

    return Array.from(map.entries())
      .map(([method, data]) => {
        const total = Math.round(data.total * 100) / 100;
        const avg = data.count > 0 ? Math.round((total / data.count) * 100) / 100 : 0;
        const pct = totalExpense > 0 ? Math.round((total / totalExpense) * 1000) / 10 : 0;

        return {
          paymentMethod: method.replace('_', ' '),
          totalSpending: total,
          transactionCount: data.count,
          averageTransaction: avg,
          percentageOfSpending: pct,
        };
      })
      .sort((a, b) => b.totalSpending - a.totalSpending);
  },

  /**
   * Account-level spending and income breakdown
   */
  calculateAccountAnalytics(transactions: AnalyticsTransaction[]): AccountAnalyticsSummary[] {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    const totalExpense = expenseTxns.reduce((sum, t) => sum + t.displayAmount, 0);

    const map = new Map<
      string,
      {
        name: string;
        income: number;
        expenses: number;
        count: number;
      }
    >();

    for (const tx of transactions) {
      const id = tx.accountId;
      if (!map.has(id)) {
        map.set(id, {
          name: tx.accountName,
          income: 0,
          expenses: 0,
          count: 0,
        });
      }
      const data = map.get(id)!;
      data.count += 1;
      if (tx.type === 'INCOME') data.income += tx.displayAmount;
      else if (tx.type === 'EXPENSE') data.expenses += tx.displayAmount;
    }

    return Array.from(map.entries())
      .map(([accountId, data]) => {
        const income = Math.round(data.income * 100) / 100;
        const expenses = Math.round(data.expenses * 100) / 100;
        const netFlow = Math.round((income - expenses) * 100) / 100;
        const pct = totalExpense > 0 ? Math.round((expenses / totalExpense) * 1000) / 10 : 0;

        return {
          accountId,
          accountName: data.name,
          totalIncome: income,
          totalExpenses: expenses,
          netFlow,
          transactionCount: data.count,
          expensePercentage: pct,
        };
      })
      .sort((a, b) => b.totalExpenses - a.totalExpenses);
  },

  /**
   * Extract factual behavioral profile and features for Module 5
   */
  calculateBehavioralProfile(
    transactions: AnalyticsTransaction[],
    startDate: Date,
    endDate: Date
  ): { profile: BehavioralProfile; features: BehavioralFeatures } {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    const totalExpense = expenseTxns.reduce((sum, t) => sum + t.displayAmount, 0);

    // Day of week stats
    const dayCounts = new Map<string, number>();
    const dayAmounts = new Map<string, number>();
    for (const tx of expenseTxns) {
      dayCounts.set(tx.weekday, (dayCounts.get(tx.weekday) || 0) + 1);
      dayAmounts.set(tx.weekday, (dayAmounts.get(tx.weekday) || 0) + tx.displayAmount);
    }

    let mostActiveDay = 'None';
    let maxDayCount = 0;
    for (const [day, count] of dayCounts.entries()) {
      if (count > maxDayCount) {
        maxDayCount = count;
        mostActiveDay = day;
      }
    }

    let highestSpendingDay = 'None';
    let maxDayAmount = 0;
    for (const [day, amount] of dayAmounts.entries()) {
      if (amount > maxDayAmount) {
        maxDayAmount = amount;
        highestSpendingDay = day;
      }
    }

    // Category frequency vs total amount
    const catCounts = new Map<string, number>();
    const catAmounts = new Map<string, number>();
    for (const tx of expenseTxns) {
      catCounts.set(tx.category, (catCounts.get(tx.category) || 0) + 1);
      catAmounts.set(tx.category, (catAmounts.get(tx.category) || 0) + tx.displayAmount);
    }

    let highestSpendingCategory = 'None';
    let maxCatAmount = 0;
    for (const [cat, amount] of catAmounts.entries()) {
      if (amount > maxCatAmount) {
        maxCatAmount = amount;
        highestSpendingCategory = cat;
      }
    }

    let mostFrequentCategory = 'None';
    let maxCatCount = 0;
    for (const [cat, count] of catCounts.entries()) {
      if (count > maxCatCount) {
        maxCatCount = count;
        mostFrequentCategory = cat;
      }
    }

    // Weekend spend share
    const weekendExpense = expenseTxns
      .filter((t) => t.isWeekend)
      .reduce((sum, t) => sum + t.displayAmount, 0);
    const weekendSpendingShare =
      totalExpense > 0 ? Math.round((weekendExpense / totalExpense) * 1000) / 10 : 0;

    // Period days & velocity
    const periodMs = Math.max(1000 * 60 * 60 * 24, endDate.getTime() - startDate.getTime());
    const totalPeriodDays = Math.max(1, Math.round(periodMs / (1000 * 60 * 60 * 24)));
    const uniqueActiveDays = new Set(expenseTxns.map((t) => t.dateString)).size;
    const activeSpendingDaysRatio =
      totalPeriodDays > 0 ? Math.round((uniqueActiveDays / totalPeriodDays) * 1000) / 10 : 0;
    const dailyTransactionVelocity =
      totalPeriodDays > 0 ? Math.round((transactions.length / totalPeriodDays) * 10) / 10 : 0;

    // Largest transaction share
    const largestExpense = expenseTxns.length > 0 ? Math.max(...expenseTxns.map((t) => t.displayAmount)) : 0;
    const largestTransactionShare =
      totalExpense > 0 ? Math.round((largestExpense / totalExpense) * 1000) / 10 : 0;

    const averageExpenseSize =
      expenseTxns.length > 0 ? Math.round((totalExpense / expenseTxns.length) * 100) / 100 : 0;

    // Descriptive factual summary bullets (NO speculative advice)
    const summaryBullets: string[] = [];
    if (mostActiveDay !== 'None') {
      summaryBullets.push(`Most frequent transaction day: ${mostActiveDay} (${maxDayCount} transactions).`);
    }
    if (highestSpendingDay !== 'None') {
      summaryBullets.push(`Highest volume spending day: ${highestSpendingDay} (₹${Math.round(maxDayAmount).toLocaleString('en-IN')}).`);
    }
    if (highestSpendingCategory !== 'None') {
      summaryBullets.push(`Top spending category: ${highestSpendingCategory} (₹${Math.round(maxCatAmount).toLocaleString('en-IN')}).`);
    }
    if (mostFrequentCategory !== 'None') {
      summaryBullets.push(`Most frequently recorded category: ${mostFrequentCategory} (${maxCatCount} entries).`);
    }
    if (weekendSpendingShare > 0) {
      summaryBullets.push(`Weekend share: ${weekendSpendingShare}% of total expenses occurred on Saturdays and Sundays.`);
    }
    if (largestTransactionShare > 0) {
      summaryBullets.push(`Single largest expense accounted for ${largestTransactionShare}% of total period spending.`);
    }

    const dist = BehavioralAnalyticsService.calculateDistribution(transactions);
    const recurring = BehavioralAnalyticsService.detectRecurringPatterns(transactions);

    const sortedCats = Array.from(catAmounts.values()).sort((a, b) => b - a);
    const top3CatTotal = sortedCats.slice(0, 3).reduce((sum, a) => sum + a, 0);
    const top3CatPct = totalExpense > 0 ? Math.round((top3CatTotal / totalExpense) * 1000) / 10 : 0;

    const profile: BehavioralProfile = {
      mostActiveDay,
      highestSpendingDay,
      highestSpendingCategory,
      mostFrequentCategory,
      averageExpenseSize,
      weekendSpendingShare,
      activeSpendingDaysRatio,
      dailyTransactionVelocity,
      largestTransactionShare,
      summaryBullets,
    };

    const features: BehavioralFeatures = {
      averageDailySpend: totalPeriodDays > 0 ? Math.round((totalExpense / totalPeriodDays) * 100) / 100 : 0,
      medianTransactionAmount: dist.median,
      averageTransactionAmount: dist.mean,
      transactionFrequencyPerDay: dailyTransactionVelocity,
      weekendSpendingShare,
      categoryConcentrationTop3: top3CatPct,
      largestExpenseAmount: largestExpense,
      potentialRecurringCount: recurring.length,
      standardDeviation: dist.standardDeviation,
      p90ExpenseAmount: dist.percentiles.p90,
    };

    return { profile, features };
  },
};
