import type { GrowthAnalysisResult } from './growth-analysis.service';
import type { RollingStatisticsResult } from './rolling-statistics.service';
import type { VolatilityAnalysisResult } from './volatility.service';
import type { SeasonalityAnalysisResult } from './seasonality.service';
import type { SpendingMomentumResult } from './spending-momentum.service';
import type { TimeSeriesResult } from './time-series.service';

export type TrendInsightType =
  | 'GROWTH_SPIKE'
  | 'SAVINGS_GROWTH'
  | 'SAVINGS_DECLINE'
  | 'VOLATILITY_ALERT'
  | 'ROLLING_TREND'
  | 'SEASONAL_PEAK'
  | 'MOMENTUM_ALERT'
  | 'INCOME_EXPENSE_DISPARITY';

export interface TrendInsightItem {
  id: string;
  type: TrendInsightType;
  title: string;
  message: string;
  confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  impactScore: number; // 0-100
  financialValue?: number;
  category?: string;
  recommendation?: string;
}

export const TrendInsightsGeneratorService = {
  /**
   * Generates prioritized, explainable time-series trend insights
   */
  generateTrendInsights(params: {
    timeSeries: TimeSeriesResult;
    rollingStats: RollingStatisticsResult;
    growth: GrowthAnalysisResult;
    volatility: VolatilityAnalysisResult;
    seasonality: SeasonalityAnalysisResult;
    momentum: SpendingMomentumResult;
  }): TrendInsightItem[] {
    const { timeSeries, rollingStats, growth, volatility, seasonality, momentum } = params;
    const candidates: TrendInsightItem[] = [];

    // 1. Income vs Expense Growth Disparity
    const { incomeGrowthPercentage, expenseGrowthPercentage, expenseTrajectory } =
      growth.periodComparison;

    if (
      incomeGrowthPercentage !== null &&
      expenseGrowthPercentage !== null &&
      expenseGrowthPercentage > incomeGrowthPercentage + 8.0
    ) {
      candidates.push({
        id: 'trend_income_expense_disparity',
        type: 'INCOME_EXPENSE_DISPARITY',
        title: 'Expense Growth Exceeding Income Growth',
        message: `Your expenses grew by ${expenseGrowthPercentage.toFixed(1)}% while income grew by only ${incomeGrowthPercentage.toFixed(1)}%, creating downward pressure on net savings.`,
        confidence: 'HIGH',
        impactScore: 90,
        recommendation:
          'Review recent spending acceleration in discretionary categories to restore your savings rate.',
      });
    }

    // 2. Fastest Growing Category Alert
    if (growth.fastestGrowingCategories.length > 0) {
      const topGrower = growth.fastestGrowingCategories[0];
      if (topGrower.growthRatePercentage && topGrower.growthRatePercentage >= 15.0) {
        candidates.push({
          id: `trend_growth_${topGrower.category.toLowerCase().replace(/\s+/g, '_')}`,
          type: 'GROWTH_SPIKE',
          title: `${topGrower.category} Spending Surge`,
          message: topGrower.explanation,
          confidence: 'HIGH',
          impactScore: Math.min(85, Math.round(topGrower.growthRatePercentage * 1.5)),
          financialValue: topGrower.absoluteChange,
          category: topGrower.category,
        });
      }
    }

    // 3. Rolling Average Trend Direction
    if (rollingStats.trendDirection !== 'STABLE' && rollingStats.percentageChange !== null) {
      candidates.push({
        id: 'trend_rolling_average',
        type: 'ROLLING_TREND',
        title:
          rollingStats.trendDirection === 'UPWARD'
            ? 'Upward Spending Trend'
            : 'Downward Spending Trend',
        message: rollingStats.summaryText,
        confidence: timeSeries.totalPeriods >= 7 ? 'HIGH' : 'MEDIUM',
        impactScore: 75,
      });
    }

    // 4. Spending Momentum (Recent 30 Days)
    if (
      momentum.totalDirection === 'INCREASING' &&
      momentum.totalMomentumPercentage &&
      momentum.totalMomentumPercentage >= 15.0
    ) {
      candidates.push({
        id: 'trend_momentum_surge',
        type: 'MOMENTUM_ALERT',
        title: '30-Day Spending Acceleration',
        message: momentum.summaryText,
        confidence: 'HIGH',
        impactScore: 80,
        financialValue: momentum.recent30dTotalExpense - momentum.prior30dTotalExpense,
      });
    }

    // 5. Volatility Alert
    if (volatility.mostVolatileCategories.length > 0) {
      const topVolatile = volatility.mostVolatileCategories[0];
      if (topVolatile.coefficientOfVariation >= 0.7) {
        candidates.push({
          id: `trend_volatility_${topVolatile.category.toLowerCase().replace(/\s+/g, '_')}`,
          type: 'VOLATILITY_ALERT',
          title: `High Spending Volatility in ${topVolatile.category}`,
          message: topVolatile.explanation,
          confidence: topVolatile.sampleCount >= 4 ? 'HIGH' : 'MEDIUM',
          impactScore: 65,
          category: topVolatile.category,
        });
      }
    }

    // 6. Savings Trend
    const recentSavings = timeSeries.points.map((p) => p.netCashFlow);
    if (recentSavings.length >= 3) {
      const last3 = recentSavings.slice(-3);
      const isConsistentIncrease = last3[2] > last3[1] && last3[1] > last3[0];
      const isConsistentDecline = last3[2] < last3[1] && last3[1] < last3[0];

      if (isConsistentIncrease) {
        candidates.push({
          id: 'trend_savings_growing',
          type: 'SAVINGS_GROWTH',
          title: 'Positive Savings Trend',
          message:
            'Your net savings have increased for 3 consecutive periods, demonstrating strengthening financial discipline.',
          confidence: 'HIGH',
          impactScore: 85,
        });
      } else if (isConsistentDecline) {
        candidates.push({
          id: 'trend_savings_declining',
          type: 'SAVINGS_DECLINE',
          title: 'Declining Savings Margin',
          message:
            'Net savings have decreased for 3 consecutive periods. Spending growth may be eroding your surplus.',
          confidence: 'HIGH',
          impactScore: 85,
        });
      }
    }

    // 7. Seasonality Peak Indicator
    if (seasonality.hasSufficientData && seasonality.topSeasonalPeaks.length > 0) {
      const topPeak = seasonality.topSeasonalPeaks[0];
      candidates.push({
        id: `trend_seasonality_${topPeak.monthName.toLowerCase()}`,
        type: 'SEASONAL_PEAK',
        title: `Seasonal Pattern: ${topPeak.monthName}`,
        message: topPeak.explanation,
        confidence: seasonality.confidence,
        impactScore: 70,
        category: topPeak.prominentCategory,
      });
    }

    // Sort by impact score descending and take top 5
    candidates.sort((a, b) => b.impactScore - a.impactScore);
    return candidates.slice(0, 5);
  },
};
