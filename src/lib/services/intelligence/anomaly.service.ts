import { Statistics } from '@/lib/utils/statistics';
import type { AnalyticsTransaction } from '../analytics/preprocessing.service';
import type { Baseline, AnomalyEvidence, Insight, InsightSeverity, InsightConfidence } from './types';
import { BaselineService } from './baseline.service';

export const AnomalyService = {
  /**
   * Multi-signal statistical anomaly detection across expense transactions
   */
  detectTransactionAnomalies(
    transactions: AnalyticsTransaction[],
    overallBaseline: Baseline,
    categoryBaselines: Map<string, Baseline>,
    periodKey: string
  ): Insight[] {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    if (expenseTxns.length < 3) return [];

    const insights: Insight[] = [];

    for (const tx of expenseTxns) {
      const amount = tx.displayAmount;
      if (amount <= 0) continue;

      const catBaseline = categoryBaselines.get(tx.category) || overallBaseline;

      // 1. IQR Outlier Signal
      let isIqrOutlier = false;
      const iqrBound =
        catBaseline.quartiles.iqr > 0
          ? Math.round((catBaseline.quartiles.q3 + 1.5 * catBaseline.quartiles.iqr) * 100) / 100
          : Math.round((overallBaseline.quartiles.q3 + 1.5 * overallBaseline.quartiles.iqr) * 100) / 100;

      if (iqrBound > 0 && amount > iqrBound && (catBaseline.sampleSize >= 4 || overallBaseline.sampleSize >= 4)) {
        isIqrOutlier = true;
      }

      // 2. Z-Score Outlier Signal
      let isZScoreOutlier = false;
      let zScore = 0;
      const sd = catBaseline.sampleSize >= 5 && catBaseline.standardDeviation > 0
        ? catBaseline.standardDeviation
        : overallBaseline.standardDeviation;
      const mean = catBaseline.sampleSize >= 5 && catBaseline.mean > 0
        ? catBaseline.mean
        : overallBaseline.mean;

      if (sd > 0 && (catBaseline.sampleSize >= 5 || overallBaseline.sampleSize >= 5)) {
        zScore = Math.round(((amount - mean) / sd) * 10) / 10;
        if (zScore >= 2.5) {
          isZScoreOutlier = true;
        }
      }

      // 3. Category Baseline Multiplier Signal
      let isCategoryOutlier = false;
      const median = catBaseline.median > 0 ? catBaseline.median : overallBaseline.median;
      const multiplier = median > 0 ? Math.round((amount / median) * 10) / 10 : 1;

      if (median > 0 && multiplier >= 2.5 && amount >= 500 && catBaseline.sampleSize >= 3) {
        isCategoryOutlier = true;
      }

      // Count positive signals
      const signalsCount = (isIqrOutlier ? 1 : 0) + (isZScoreOutlier ? 1 : 0) + (isCategoryOutlier ? 1 : 0);

      // Only flag if at least 2 statistical signals trigger, or 1 very strong signal (z >= 3.5 or multiplier >= 4x)
      if (signalsCount >= 2 || (signalsCount === 1 && (zScore >= 3.5 || multiplier >= 4))) {
        let confidence: InsightConfidence = 'MEDIUM';
        if (signalsCount >= 3 || zScore >= 3.5) confidence = 'HIGH';
        else if (signalsCount === 1) confidence = 'LOW';

        const severity: InsightSeverity = multiplier >= 4 || zScore >= 3.5 || amount >= 10000 ? 'WARNING' : 'NOTICE';

        const summaryBullets: string[] = [];
        if (multiplier >= 1.5) {
          summaryBullets.push(`${multiplier}× higher than your ${tx.category} typical median of ₹${median.toLocaleString('en-IN')}.`);
        }
        if (isIqrOutlier && iqrBound > 0) {
          summaryBullets.push(`Exceeds the statistical IQR upper bound threshold of ₹${iqrBound.toLocaleString('en-IN')}.`);
        }
        if (isZScoreOutlier && zScore > 0) {
          summaryBullets.push(`Z-score of ${zScore} standard deviations above historical mean.`);
        }

        const anomalyEvidence: AnomalyEvidence = {
          isIqrOutlier,
          iqrUpperBound: iqrBound,
          isZScoreOutlier,
          zScore,
          isCategoryOutlier,
          categoryMedian: median,
          multiplierOfMedian: multiplier,
          signalsCount,
          summary: summaryBullets,
        };

        insights.push({
          id: `anomaly-tx-${tx.transactionId}`,
          fingerprint: `anomaly-tx-${tx.transactionId}`,
          type: 'TRANSACTION_AMOUNT_ANOMALY',
          category: 'ANOMALY',
          title: `Unusual ₹${amount.toLocaleString('en-IN')} ${tx.category} transaction`,
          message: `A ₹${amount.toLocaleString('en-IN')} expense recorded on ${tx.dateString} (${tx.description}) is significantly higher than your typical spending baseline.`,
          severity,
          confidence,
          priorityScore: Math.min(99, Math.round(75 + signalsCount * 6 + Math.min(10, multiplier))),
          detectedAt: new Date().toISOString(),
          metricLabel: 'Outlier Transaction',
          currentValue: amount,
          previousValue: median,
          percentageChange: multiplier > 1 ? Math.round((multiplier - 1) * 100) : null,
          explanation: summaryBullets,
          recommendedAction: {
            label: 'Inspect transaction',
            actionType: 'NAVIGATE_TRANSACTIONS',
            targetUrl: `/transactions?search=${encodeURIComponent(tx.description)}`,
          },
          anomalyEvidence,
          supportingData: {
            amount,
            description: tx.description,
            date: tx.dateString,
            accountName: tx.accountName,
            category: tx.category,
            baselineMedian: median,
            iqrThreshold: iqrBound,
          },
          relatedTransactionIds: [tx.transactionId],
          relatedTransactions: [
            {
              id: tx.transactionId,
              description: tx.description,
              amount: tx.displayAmount,
              date: tx.dateString,
              category: tx.category,
              accountName: tx.accountName,
              paymentMethod: tx.paymentMethod,
            },
          ],
          relatedCategory: tx.category,
          relatedAccount: tx.accountName,
          status: 'NEW',
        });
      }
    }

    return insights;
  },

  /**
   * Daily spending spike detection
   */
  detectDailySpikes(
    transactions: AnalyticsTransaction[],
    dailyBaseline: Baseline,
    periodKey: string
  ): Insight[] {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    if (expenseTxns.length < 5 || dailyBaseline.sampleSize < 3) return [];

    const dayMap = new Map<string, { total: number; txns: AnalyticsTransaction[] }>();

    for (const tx of expenseTxns) {
      if (!dayMap.has(tx.dateString)) {
        dayMap.set(tx.dateString, { total: 0, txns: [] });
      }
      const entry = dayMap.get(tx.dateString)!;
      entry.total += tx.displayAmount;
      entry.txns.push(tx);
    }

    const insights: Insight[] = [];
    const avgDaily = dailyBaseline.mean > 0 ? dailyBaseline.mean : dailyBaseline.median;

    if (avgDaily <= 0) return [];

    for (const [dateStr, data] of dayMap.entries()) {
      const dailyTotal = Math.round(data.total * 100) / 100;
      const multiplier = Math.round((dailyTotal / avgDaily) * 10) / 10;

      // Spike criteria: at least 3x average daily spending and minimum ₹2,000 outlay
      if (multiplier >= 3.0 && dailyTotal >= 2000) {
        const severity: InsightSeverity = multiplier >= 5.0 || dailyTotal >= 10000 ? 'WARNING' : 'NOTICE';

        insights.push({
          id: `spike-day-${dateStr}-${periodKey}`,
          fingerprint: `spike-day-${dateStr}-${periodKey}`,
          type: 'DAILY_SPENDING_SPIKE',
          category: 'ANOMALY',
          title: `Spending spike on ${dateStr} (₹${dailyTotal.toLocaleString('en-IN')})`,
          message: `Total expenditure on ${dateStr} reached ₹${dailyTotal.toLocaleString('en-IN')}, which is ${multiplier}× your daily average baseline of ₹${Math.round(avgDaily).toLocaleString('en-IN')}.`,
          severity,
          confidence: dailyBaseline.sampleSize >= 7 ? 'HIGH' : 'MEDIUM',
          priorityScore: Math.min(94, Math.round(70 + Math.min(20, multiplier * 3))),
          detectedAt: new Date().toISOString(),
          metricLabel: 'Daily Expenditure',
          currentValue: dailyTotal,
          previousValue: avgDaily,
          percentageChange: Math.round((multiplier - 1) * 100),
          explanation: [
            `Daily outlay of ₹${dailyTotal.toLocaleString('en-IN')} across ${data.txns.length} transactions.`,
            `${multiplier}× higher than your normal daily spending baseline of ₹${Math.round(avgDaily).toLocaleString('en-IN')}.`,
          ],
          recommendedAction: {
            label: 'View day transactions',
            actionType: 'NAVIGATE_TRANSACTIONS',
            targetUrl: `/transactions?startDate=${dateStr}&endDate=${dateStr}`,
          },
          anomalyEvidence: {
            isIqrOutlier: true,
            iqrUpperBound: avgDaily * 2,
            isZScoreOutlier: multiplier >= 3,
            zScore: multiplier,
            isCategoryOutlier: false,
            categoryMedian: avgDaily,
            multiplierOfMedian: multiplier,
            isDailySpike: true,
            dailyMovingAverage: avgDaily,
            signalsCount: 2,
            summary: [`${multiplier}× higher than daily average baseline.`],
          },
          relatedTransactionIds: data.txns.map((t) => t.transactionId),
          relatedTransactions: data.txns.map((t) => ({
            id: t.transactionId,
            description: t.description,
            amount: t.displayAmount,
            date: t.dateString,
            category: t.category,
            accountName: t.accountName,
            paymentMethod: t.paymentMethod,
          })),
          status: 'NEW',
        });
      }
    }

    return insights;
  },
};
