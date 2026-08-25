import { Statistics } from '@/lib/utils/statistics';
import type { AnalyticsTransaction } from '../analytics/preprocessing.service';
import type { DescriptiveOverview, CategorySummary } from '../analytics/descriptive.service';
import type { PeriodComparisonResult } from '../analytics/temporal.service';
import type { Insight, InsightSeverity, InsightConfidence } from './types';

export const TrendInsightService = {
  /**
   * Evaluate category-level spending trends and significant increases/decreases
   */
  detectCategoryTrends(
    currentCategories: CategorySummary[],
    prevCategories: CategorySummary[],
    periodKey: string
  ): Insight[] {
    const insights: Insight[] = [];
    const prevMap = new Map<string, CategorySummary>();
    for (const c of prevCategories) {
      prevMap.set(c.category, c);
    }

    const SIGNIFICANT_PCT_THRESHOLD = 15; // Minimum 15% change
    const MIN_ABSOLUTE_CHANGE_INR = 500; // Filter out tiny noise (e.g. ₹50 -> ₹80)

    let largestAbsoluteIncreaseCategory: { category: string; increase: number; current: number; prev: number; pct: number | null } | null = null;
    let fastestGrowingCategory: { category: string; pct: number; current: number; prev: number; increase: number } | null = null;

    for (const curr of currentCategories) {
      const prev = prevMap.get(curr.category);
      const prevAmount = prev ? prev.totalAmount : 0;
      const currentAmount = curr.totalAmount;
      const absDiff = Math.round((currentAmount - prevAmount) * 100) / 100;
      const pctChange = Statistics.percentageChange(currentAmount, prevAmount);

      // Track largest absolute increase
      if (absDiff > 0 && absDiff >= MIN_ABSOLUTE_CHANGE_INR) {
        if (!largestAbsoluteIncreaseCategory || absDiff > largestAbsoluteIncreaseCategory.increase) {
          largestAbsoluteIncreaseCategory = {
            category: curr.category,
            increase: absDiff,
            current: currentAmount,
            prev: prevAmount,
            pct: pctChange,
          };
        }
      }

      // Track fastest growing category (requiring meaningful absolute increase)
      if (pctChange !== null && pctChange >= SIGNIFICANT_PCT_THRESHOLD && absDiff >= MIN_ABSOLUTE_CHANGE_INR) {
        if (!fastestGrowingCategory || pctChange > fastestGrowingCategory.pct) {
          fastestGrowingCategory = {
            category: curr.category,
            pct: pctChange,
            current: currentAmount,
            prev: prevAmount,
            increase: absDiff,
          };
        }
      }

      // Category Increase candidate
      if (pctChange !== null && pctChange >= SIGNIFICANT_PCT_THRESHOLD && absDiff >= MIN_ABSOLUTE_CHANGE_INR) {
        const severity: InsightSeverity = pctChange >= 40 || absDiff >= 5000 ? 'WARNING' : 'NOTICE';
        const confidence: InsightConfidence = curr.count >= 3 && prev && prev.count >= 2 ? 'HIGH' : 'MEDIUM';

        insights.push({
          id: `trend-inc-${curr.category}-${periodKey}`,
          fingerprint: `trend-cat-inc-${curr.category}-${periodKey}`,
          type: 'CATEGORY_SPENDING_INCREASE',
          category: 'CATEGORY_CHANGE',
          title: `${curr.category} spending increased ${Math.round(pctChange)}%`,
          message: `${curr.category} outlays reached ₹${currentAmount.toLocaleString('en-IN')}, up ₹${absDiff.toLocaleString('en-IN')} (+${Math.round(pctChange)}%) from ₹${prevAmount.toLocaleString('en-IN')} previously.`,
          severity,
          confidence,
          priorityScore: Math.min(95, Math.round(50 + Math.min(30, pctChange / 2) + Math.min(15, absDiff / 500))),
          detectedAt: new Date().toISOString(),
          metricLabel: 'Category Spending',
          currentValue: currentAmount,
          previousValue: prevAmount,
          percentageChange: Math.round(pctChange * 10) / 10,
          absoluteChange: absDiff,
          explanation: [
            `Total expenditure grew from ₹${prevAmount.toLocaleString('en-IN')} to ₹${currentAmount.toLocaleString('en-IN')}.`,
            `Represents a net increase of ₹${absDiff.toLocaleString('en-IN')} across ${curr.count} transactions.`,
            `${curr.category} accounts for ${curr.percentage.toFixed(1)}% of your total spending this period.`,
          ],
          recommendedAction: {
            label: `View ${curr.category} details`,
            actionType: 'VIEW_CATEGORY',
            targetUrl: `/analytics?category=${encodeURIComponent(curr.category)}`,
          },
          supportingData: {
            category: curr.category,
            currentCount: curr.count,
            previousCount: prev?.count || 0,
            avgTransaction: curr.avgTransaction,
          },
          relatedTransactionIds: [],
          relatedCategory: curr.category,
          status: 'NEW',
        });
      }

      // Category Decrease candidate
      if (pctChange !== null && pctChange <= -SIGNIFICANT_PCT_THRESHOLD && Math.abs(absDiff) >= MIN_ABSOLUTE_CHANGE_INR) {
        const dropPct = Math.abs(Math.round(pctChange));
        insights.push({
          id: `trend-dec-${curr.category}-${periodKey}`,
          fingerprint: `trend-cat-dec-${curr.category}-${periodKey}`,
          type: 'CATEGORY_SPENDING_DECREASE',
          category: 'CATEGORY_CHANGE',
          title: `${curr.category} spending decreased ${dropPct}%`,
          message: `${curr.category} expenses dropped to ₹${currentAmount.toLocaleString('en-IN')}, down ₹${Math.abs(absDiff).toLocaleString('en-IN')} (-${dropPct}%) compared to ₹${prevAmount.toLocaleString('en-IN')} in the prior period.`,
          severity: 'INFO',
          confidence: curr.count >= 2 && prev && prev.count >= 2 ? 'HIGH' : 'MEDIUM',
          priorityScore: Math.min(80, Math.round(40 + Math.min(25, dropPct / 2))),
          detectedAt: new Date().toISOString(),
          metricLabel: 'Category Spending',
          currentValue: currentAmount,
          previousValue: prevAmount,
          percentageChange: Math.round(pctChange * 10) / 10,
          absoluteChange: absDiff,
          explanation: [
            `Total expenditure dropped by ₹${Math.abs(absDiff).toLocaleString('en-IN')} from the previous period.`,
            `Recorded ${curr.count} transactions compared to ${prev?.count || 0} previously.`,
          ],
          recommendedAction: {
            label: 'View category breakdown',
            actionType: 'NAVIGATE_ANALYTICS',
            targetUrl: `/analytics?category=${encodeURIComponent(curr.category)}`,
          },
          supportingData: {
            category: curr.category,
            currentCount: curr.count,
            previousCount: prev?.count || 0,
          },
          relatedTransactionIds: [],
          relatedCategory: curr.category,
          status: 'NEW',
        });
      }
    }

    // Special insight: Largest Absolute Category Increase
    if (
      largestAbsoluteIncreaseCategory &&
      largestAbsoluteIncreaseCategory.increase >= 2000 &&
      currentCategories.length >= 2
    ) {
      insights.push({
        id: `trend-largest-abs-${largestAbsoluteIncreaseCategory.category}-${periodKey}`,
        fingerprint: `trend-largest-abs-${largestAbsoluteIncreaseCategory.category}-${periodKey}`,
        type: 'LARGEST_ABSOLUTE_INCREASE',
        category: 'TREND',
        title: `${largestAbsoluteIncreaseCategory.category} had the largest absolute increase`,
        message: `${largestAbsoluteIncreaseCategory.category} rose by ₹${largestAbsoluteIncreaseCategory.increase.toLocaleString('en-IN')}, representing the highest nominal spending jump across all categories.`,
        severity: 'NOTICE',
        confidence: 'HIGH',
        priorityScore: 78,
        detectedAt: new Date().toISOString(),
        metricLabel: 'Absolute Spending Increase',
        currentValue: largestAbsoluteIncreaseCategory.current,
        previousValue: largestAbsoluteIncreaseCategory.prev,
        percentageChange: largestAbsoluteIncreaseCategory.pct,
        absoluteChange: largestAbsoluteIncreaseCategory.increase,
        explanation: [
          `Increased by ₹${largestAbsoluteIncreaseCategory.increase.toLocaleString('en-IN')} (from ₹${largestAbsoluteIncreaseCategory.prev.toLocaleString('en-IN')} to ₹${largestAbsoluteIncreaseCategory.current.toLocaleString('en-IN')}).`,
          `This is the single largest monetary increase among all active spending categories.`,
        ],
        relatedTransactionIds: [],
        relatedCategory: largestAbsoluteIncreaseCategory.category,
        status: 'NEW',
      });
    }

    return insights;
  },

  /**
   * Evaluate Savings Rate and Cash Flow changes
   */
  detectSavingsAndCashFlow(
    currentOverview: DescriptiveOverview,
    comparison: PeriodComparisonResult,
    periodKey: string
  ): Insight[] {
    const insights: Insight[] = [];
    const currentSavingsRate = currentOverview.savingsRate;
    const prevSavingsRate = comparison.previous.savingsRate;

    // 1. Savings Rate Shift
    if (currentSavingsRate !== null && prevSavingsRate !== null) {
      const rateDiff = Math.round((currentSavingsRate - prevSavingsRate) * 10) / 10;

      if (rateDiff <= -10) {
        // Meaningful drop in savings rate
        insights.push({
          id: `savings-rate-drop-${periodKey}`,
          fingerprint: `savings-rate-drop-${periodKey}`,
          type: 'SAVINGS_RATE_DROP',
          category: 'SAVINGS',
          title: `Savings rate decreased from ${prevSavingsRate.toFixed(1)}% to ${currentSavingsRate.toFixed(1)}%`,
          message: `Your net savings rate shifted down by ${Math.abs(rateDiff).toFixed(1)} percentage points compared to the previous period.`,
          severity: rateDiff <= -20 ? 'WARNING' : 'NOTICE',
          confidence: currentOverview.totalIncome > 0 ? 'HIGH' : 'MEDIUM',
          priorityScore: Math.min(90, Math.round(60 + Math.abs(rateDiff))),
          detectedAt: new Date().toISOString(),
          metricLabel: 'Savings Rate',
          currentValue: currentSavingsRate,
          previousValue: prevSavingsRate,
          percentageChange: rateDiff,
          explanation: [
            `Current period net savings: ₹${currentOverview.netCashFlow.toLocaleString('en-IN')} on ₹${currentOverview.totalIncome.toLocaleString('en-IN')} income.`,
            `Previous period net savings: ₹${comparison.previous.savings.toLocaleString('en-IN')} on ₹${comparison.previous.income.toLocaleString('en-IN')} income.`,
            `Expenses totaled ₹${currentOverview.totalExpenses.toLocaleString('en-IN')}.`,
          ],
          recommendedAction: {
            label: 'Review cash flow',
            actionType: 'NAVIGATE_ANALYTICS',
            targetUrl: '/analytics',
          },
          relatedTransactionIds: [],
          status: 'NEW',
        });
      } else if (rateDiff >= 10) {
        // Meaningful improvement in savings rate
        insights.push({
          id: `savings-rate-improved-${periodKey}`,
          fingerprint: `savings-rate-improved-${periodKey}`,
          type: 'SAVINGS_RATE_IMPROVED',
          category: 'SAVINGS',
          title: `Savings rate improved from ${prevSavingsRate.toFixed(1)}% to ${currentSavingsRate.toFixed(1)}%`,
          message: `Your net savings rate increased by +${rateDiff.toFixed(1)} percentage points relative to the prior period.`,
          severity: 'INFO',
          confidence: 'HIGH',
          priorityScore: 70,
          detectedAt: new Date().toISOString(),
          metricLabel: 'Savings Rate',
          currentValue: currentSavingsRate,
          previousValue: prevSavingsRate,
          percentageChange: rateDiff,
          explanation: [
            `Retained ₹${currentOverview.netCashFlow.toLocaleString('en-IN')} out of ₹${currentOverview.totalIncome.toLocaleString('en-IN')} total income.`,
            `Prior period savings rate was ${prevSavingsRate.toFixed(1)}%.`,
          ],
          recommendedAction: {
            label: 'View savings progression',
            actionType: 'NAVIGATE_ANALYTICS',
            targetUrl: '/analytics',
          },
          relatedTransactionIds: [],
          status: 'NEW',
        });
      }
    }

    // 2. Net Deficit / Negative Cash Flow Warning
    if (currentOverview.totalIncome > 0 && currentOverview.totalExpenses > currentOverview.totalIncome) {
      const deficit = currentOverview.totalExpenses - currentOverview.totalIncome;
      insights.push({
        id: `cash-flow-deficit-${periodKey}`,
        fingerprint: `cash-flow-deficit-${periodKey}`,
        type: 'CASH_FLOW_DEFICIT',
        category: 'CASH_FLOW',
        title: `Period expenses exceeded total income by ₹${deficit.toLocaleString('en-IN')}`,
        message: `Total outflows (₹${currentOverview.totalExpenses.toLocaleString('en-IN')}) were greater than total inflows (₹${currentOverview.totalIncome.toLocaleString('en-IN')}) during this period.`,
        severity: 'WARNING',
        confidence: 'HIGH',
        priorityScore: 88,
        detectedAt: new Date().toISOString(),
        metricLabel: 'Net Cash Flow',
        currentValue: currentOverview.netCashFlow,
        previousValue: comparison.previous.savings,
        absoluteChange: -deficit,
        explanation: [
          `Outflow: ₹${currentOverview.totalExpenses.toLocaleString('en-IN')}. Inflow: ₹${currentOverview.totalIncome.toLocaleString('en-IN')}.`,
          `Net period cash flow resulted in -₹${deficit.toLocaleString('en-IN')}.`,
        ],
        recommendedAction: {
          label: 'Inspect expense breakdown',
          actionType: 'NAVIGATE_ANALYTICS',
          targetUrl: '/analytics',
        },
        relatedTransactionIds: [],
        status: 'NEW',
      });
    }

    return insights;
  },
};
