import type { AnalyticsTransaction } from '../analytics/preprocessing.service';
import type { WeekdayWeekendAnalysis, DayOfWeekPoint } from '../analytics/temporal.service';
import type { PotentialRecurringPattern } from '../analytics/behavioral.service';
import type { Insight, InsightSeverity, InsightConfidence } from './types';

export const BehavioralInsightService = {
  /**
   * Evaluate weekday vs weekend spending disparity
   */
  detectWeekendDisparity(
    weekdayWeekend: WeekdayWeekendAnalysis,
    periodKey: string
  ): Insight | null {
    if (weekdayWeekend.weekdayCount === 0 || weekdayWeekend.weekendCount === 0) return null;

    const weekdayAvg = weekdayWeekend.weekdayAverageDaily;
    const weekendAvg = weekdayWeekend.weekendAverageDaily;

    if (weekdayAvg <= 0 && weekendAvg <= 0) return null;

    // Weekend significantly higher
    if (weekendAvg >= weekdayAvg * 1.35 && weekdayWeekend.weekendTotal >= 1500) {
      const disparityPct = Math.round(((weekendAvg - weekdayAvg) / Math.max(1, weekdayAvg)) * 100);
      return {
        id: `behavior-weekend-high-${periodKey}`,
        fingerprint: `behavior-weekend-high-${periodKey}`,
        type: 'WEEKEND_SPENDING_DISPARITY',
        category: 'SPENDING_PATTERN',
        title: `Weekend spending is ${disparityPct}% higher per day than weekdays`,
        message: `You average ₹${weekendAvg.toLocaleString('en-IN')}/day on Saturdays and Sundays, compared to ₹${weekdayAvg.toLocaleString('en-IN')}/day on weekdays.`,
        severity: disparityPct >= 60 ? 'NOTICE' : 'INFO',
        confidence: weekdayWeekend.weekendCount >= 4 ? 'HIGH' : 'MEDIUM',
        priorityScore: 68,
        detectedAt: new Date().toISOString(),
        metricLabel: 'Weekend Disparity',
        currentValue: weekendAvg,
        previousValue: weekdayAvg,
        percentageChange: disparityPct,
        explanation: [
          `Average weekend spend: ₹${weekendAvg.toLocaleString('en-IN')} per day across ${weekdayWeekend.weekendCount} transactions.`,
          `Average weekday spend: ₹${weekdayAvg.toLocaleString('en-IN')} per day across ${weekdayWeekend.weekdayCount} transactions.`,
          `Weekend outlays account for ${weekdayWeekend.weekendSharePercentage.toFixed(1)}% of your total period spending.`,
        ],
        recommendedAction: {
          label: 'View temporal patterns',
          actionType: 'NAVIGATE_ANALYTICS',
          targetUrl: '/analytics',
        },
        relatedTransactionIds: [],
        status: 'NEW',
      };
    }

    return null;
  },

  /**
   * Detect dominant day of week
   */
  detectDominantDayOfWeek(dayOfWeek: DayOfWeekPoint[], periodKey: string): Insight | null {
    if (!dayOfWeek || dayOfWeek.length === 0) return null;

    const totalSpending = dayOfWeek.reduce((sum, d) => sum + d.totalSpending, 0);
    if (totalSpending < 3000) return null;

    const sorted = [...dayOfWeek].sort((a, b) => b.totalSpending - a.totalSpending);
    const top = sorted[0];

    // If top day accounts for >= 28% of total spending across 7 days (expected uniform is ~14.3%)
    if (top.percentageOfSpending >= 28 && top.transactionCount >= 3) {
      return {
        id: `behavior-top-day-${top.dayName}-${periodKey}`,
        fingerprint: `behavior-top-day-${top.dayName}-${periodKey}`,
        type: 'DOMINANT_SPENDING_DAY',
        category: 'BEHAVIOR',
        title: `${top.dayName} is your most active spending day (${top.percentageOfSpending.toFixed(1)}% share)`,
        message: `${top.dayName}s represent ₹${top.totalSpending.toLocaleString('en-IN')} (${top.percentageOfSpending.toFixed(1)}%) of your overall spending across ${top.transactionCount} transactions.`,
        severity: 'INFO',
        confidence: 'HIGH',
        priorityScore: 62,
        detectedAt: new Date().toISOString(),
        metricLabel: 'Day of Week Share',
        currentValue: top.totalSpending,
        percentageChange: Math.round(top.percentageOfSpending),
        explanation: [
          `Total of ₹${top.totalSpending.toLocaleString('en-IN')} spent on ${top.dayName}s.`,
          `Average of ₹${top.averageTransaction.toLocaleString('en-IN')} per transaction.`,
          `Accounts for ${top.percentageOfSpending.toFixed(1)}% of all period expenditures.`,
        ],
        recommendedAction: {
          label: 'View day-of-week chart',
          actionType: 'NAVIGATE_ANALYTICS',
          targetUrl: '/analytics',
        },
        relatedTransactionIds: [],
        status: 'NEW',
      };
    }

    return null;
  },

  /**
   * Detect recurring subscription / bill patterns
   */
  detectRecurringInsights(
    recurringPatterns: PotentialRecurringPattern[],
    periodKey: string
  ): Insight[] {
    const insights: Insight[] = [];

    for (const rec of recurringPatterns) {
      if (rec.confidenceScore >= 0.8 && rec.occurrences >= 2) {
        insights.push({
          id: `recurring-pattern-${rec.id}-${periodKey}`,
          fingerprint: `recurring-pattern-${rec.id}-${periodKey}`,
          type: 'RECURRING_PATTERN_DETECTED',
          category: 'RECURRING',
          title: `Likely recurring ${rec.category} transaction detected (~₹${rec.amount.toLocaleString('en-IN')})`,
          message: `Identified ${rec.occurrences} repeated ${rec.category} transactions for "${rec.description}" occurring approximately every ${rec.estimatedIntervalDays} days.`,
          severity: 'INFO',
          confidence: rec.confidenceScore >= 0.85 ? 'HIGH' : 'MEDIUM',
          priorityScore: 60,
          detectedAt: new Date().toISOString(),
          metricLabel: 'Recurring Cadence',
          currentValue: rec.amount,
          explanation: [
            `Repeated amount: ₹${rec.amount.toLocaleString('en-IN')} in ${rec.category} (${rec.accountName}).`,
            `Observed cadence: ~every ${rec.estimatedIntervalDays} days (${rec.estimatedCadence.toLowerCase()}).`,
            `Most recent occurrence recorded on ${rec.lastDate}.`,
          ],
          recommendedAction: {
            label: 'Review recurring transactions',
            actionType: 'NAVIGATE_TRANSACTIONS',
            targetUrl: `/transactions?search=${encodeURIComponent(rec.description)}`,
          },
          relatedTransactionIds: [],
          relatedCategory: rec.category,
          relatedAccount: rec.accountName,
          status: 'NEW',
        });
      }
    }

    return insights;
  },

  /**
   * Detect potential duplicate transactions
   */
  detectDuplicateAlerts(transactions: AnalyticsTransaction[]): Insight[] {
    if (transactions.length < 2) return [];

    const insights: Insight[] = [];
    const map = new Map<string, AnalyticsTransaction[]>();

    for (const tx of transactions) {
      // Key: accountId + amount + type + dateString
      const key = `${tx.accountId}_${tx.amount}_${tx.type}_${tx.dateString}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(tx);
    }

    for (const [key, txList] of map.entries()) {
      if (txList.length >= 2) {
        const sample = txList[0];
        insights.push({
          id: `dup-alert-${key}`,
          fingerprint: `dup-alert-${key}`,
          type: 'POTENTIAL_DUPLICATE_TRANSACTION',
          category: 'SPENDING_PATTERN',
          title: `Potential duplicate transaction detected (₹${sample.displayAmount.toLocaleString('en-IN')})`,
          message: `${txList.length} identical ${sample.type.toLowerCase()} transactions of ₹${sample.displayAmount.toLocaleString('en-IN')} were recorded on ${sample.dateString} on ${sample.accountName}.`,
          severity: 'NOTICE',
          confidence: 'MEDIUM',
          priorityScore: 74,
          detectedAt: new Date().toISOString(),
          metricLabel: 'Duplicate Warning',
          currentValue: sample.displayAmount,
          explanation: [
            `${txList.length} transactions sharing exact amount (₹${sample.displayAmount.toLocaleString('en-IN')}), date (${sample.dateString}), and account (${sample.accountName}).`,
            `Descriptions: ${txList.map((t) => `"${t.description}"`).join(', ')}.`,
            `Note: Neither transaction has been modified or removed.`,
          ],
          recommendedAction: {
            label: 'Inspect duplicates',
            actionType: 'NAVIGATE_TRANSACTIONS',
            targetUrl: `/transactions?startDate=${sample.dateString}&endDate=${sample.dateString}`,
          },
          relatedTransactionIds: txList.map((t) => t.transactionId),
          relatedTransactions: txList.map((t) => ({
            id: t.transactionId,
            description: t.description,
            amount: t.displayAmount,
            date: t.dateString,
            category: t.category,
            accountName: t.accountName,
            paymentMethod: t.paymentMethod,
          })),
          relatedAccount: sample.accountName,
          status: 'NEW',
        });
      }
    }

    return insights;
  },
};
