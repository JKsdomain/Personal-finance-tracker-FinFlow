/**
 * Comprehensive Automated Test Suite for Module 5 Financial Intelligence & Anomaly Engine
 * Validates deterministic statistical rules, anomaly detection, baselines, and lifecycle state
 */

import { Statistics } from '../../utils/statistics';
import { PreprocessingService, type RawTransactionDoc } from '../analytics/preprocessing.service';
import { DescriptiveAnalyticsService } from '../analytics/descriptive.service';
import { TemporalAnalyticsService } from '../analytics/temporal.service';
import { BaselineService } from '../intelligence/baseline.service';
import { TrendInsightService } from '../intelligence/trend-insight.service';
import { AnomalyService } from '../intelligence/anomaly.service';
import { BehavioralInsightService } from '../intelligence/behavioral-insight.service';
import { InsightGeneratorService } from '../intelligence/insight-generator.service';
import { toMinorUnits } from '../../utils/decimal';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`❌ Assertion Failed: ${message}`);
  }
}

function runIntelligenceTests() {
  console.log('🧪 Starting Module 5 Intelligence & Anomaly Detection Test Suite...\n');

  // -------------------------------------------------------------
  // Test 1: Category Spending Changes (+33.3% Increase & -25% Decrease)
  // -------------------------------------------------------------
  console.log('Test 1: Category Spending Increase & Decrease Trend Signals');

  const prevCategories = [
    {
      category: 'Food & Dining',
      totalAmountMinor: 600000,
      totalAmount: 6000,
      count: 6,
      avgTransaction: 1000,
      medianTransaction: 1000,
      percentage: 60,
      subcategories: [],
    },
    {
      category: 'Transportation',
      totalAmountMinor: 400000,
      totalAmount: 4000,
      count: 4,
      avgTransaction: 1000,
      medianTransaction: 1000,
      percentage: 40,
      subcategories: [],
    },
  ];

  const currentCategories = [
    {
      category: 'Food & Dining',
      totalAmountMinor: 800000,
      totalAmount: 8000,
      count: 8,
      avgTransaction: 1000,
      medianTransaction: 1000,
      percentage: 72.7,
      subcategories: [],
    },
    {
      category: 'Transportation',
      totalAmountMinor: 300000,
      totalAmount: 3000,
      count: 3,
      avgTransaction: 1000,
      medianTransaction: 1000,
      percentage: 27.3,
      subcategories: [],
    },
  ];

  const categoryInsights = TrendInsightService.detectCategoryTrends(
    currentCategories,
    prevCategories,
    '30d-test'
  );

  const foodIncrease = categoryInsights.find((i) => i.type === 'CATEGORY_SPENDING_INCREASE' && i.relatedCategory === 'Food & Dining');
  assert(foodIncrease !== undefined, 'Food & Dining spending increase insight must be generated');
  assert(foodIncrease!.percentageChange === 33.3, `Expected +33.3% change, got ${foodIncrease!.percentageChange}%`);
  assert(foodIncrease!.currentValue === 8000, 'Current value must be 8000');
  assert(foodIncrease!.previousValue === 6000, 'Previous value must be 6000');

  const transportDecrease = categoryInsights.find((i) => i.type === 'CATEGORY_SPENDING_DECREASE' && i.relatedCategory === 'Transportation');
  assert(transportDecrease !== undefined, 'Transportation spending decrease insight must be generated');
  assert(transportDecrease!.percentageChange === -25, `Expected -25% change, got ${transportDecrease!.percentageChange}%`);

  console.log('✅ Test 1 Passed: Category trend shifts detected accurately (+33.3% Food increase, -25% Transport decrease).\n');

  // -------------------------------------------------------------
  // Test 2: Anomaly Detection with Controlled Outlier Dataset [100, 110, 120, 125, 130, 5000]
  // -------------------------------------------------------------
  console.log('Test 2: Controlled Anomaly Outlier Detection [100, 110, 120, 125, 130, 5000]');

  const outlierAmounts = [100, 110, 120, 125, 130, 5000];
  const outlierRawTxns: RawTransactionDoc[] = outlierAmounts.map((amt, idx) => ({
    _id: `tx-outlier-${idx}`,
    type: 'EXPENSE',
    amount: toMinorUnits(amt),
    date: new Date(`2026-08-0${idx + 1}T10:00:00Z`),
    category: 'Shopping',
    accountId: { _id: 'acc1', name: 'Primary Account' },
    description: amt === 5000 ? 'Luxury Purchase' : `Item ${idx}`,
  }));

  const outlierDataset = PreprocessingService.process(outlierRawTxns);
  const overallBaseline = BaselineService.getOverallExpenseBaseline(outlierDataset.transactions);
  const categoryBaselines = BaselineService.getCategoryBaselines(outlierDataset.transactions);

  const anomalies = AnomalyService.detectTransactionAnomalies(
    outlierDataset.transactions,
    overallBaseline,
    categoryBaselines,
    '30d-test'
  );

  assert(anomalies.length === 1, `Expected exactly 1 anomaly for ₹5,000 outlay, got ${anomalies.length}`);
  const extremeAnomaly = anomalies[0];
  assert(extremeAnomaly.currentValue === 5000, 'Anomaly current value must be 5000');
  assert(extremeAnomaly.anomalyEvidence !== undefined, 'Anomaly evidence must be attached');
  assert(extremeAnomaly.anomalyEvidence!.isIqrOutlier === true, 'Must be flagged by IQR outlier rule');
  assert(extremeAnomaly.confidence === 'HIGH' || extremeAnomaly.confidence === 'MEDIUM', 'Confidence must be HIGH or MEDIUM');
  assert(extremeAnomaly.explanation.length > 0, 'Explanation bullet list must not be empty');

  console.log('✅ Test 2 Passed: Extreme ₹5,000 transaction detected as multi-signal statistical outlier with full explainability.\n');

  // -------------------------------------------------------------
  // Test 3: Normal Distribution Dataset (False-Positive Protection)
  // -------------------------------------------------------------
  console.log('Test 3: Normal Distribution False-Positive Protection');
  const normalAmounts = [500, 550, 480, 520, 600, 510, 490, 530];
  const normalRawTxns: RawTransactionDoc[] = normalAmounts.map((amt, idx) => ({
    _id: `tx-normal-${idx}`,
    type: 'EXPENSE',
    amount: toMinorUnits(amt),
    date: new Date(`2026-08-0${idx + 1}T10:00:00Z`),
    category: 'Groceries',
    accountId: { _id: 'acc1', name: 'Primary Account' },
    description: `Grocery ${idx}`,
  }));

  const normalDataset = PreprocessingService.process(normalRawTxns);
  const normalOverallBaseline = BaselineService.getOverallExpenseBaseline(normalDataset.transactions);
  const normalCatBaselines = BaselineService.getCategoryBaselines(normalDataset.transactions);

  const normalAnomalies = AnomalyService.detectTransactionAnomalies(
    normalDataset.transactions,
    normalOverallBaseline,
    normalCatBaselines,
    '30d-test'
  );

  assert(normalAnomalies.length === 0, `Normal spending should have 0 false-positive anomalies, got ${normalAnomalies.length}`);
  console.log('✅ Test 3 Passed: Zero false-positive anomalies generated on normal uniform spending.\n');

  // -------------------------------------------------------------
  // Test 4: Zero Variance and Edge Case Handling [500, 500, 500]
  // -------------------------------------------------------------
  console.log('Test 4: Zero-Variance & Edge Case Handling [500, 500, 500]');
  const zeroVarAmounts = [500, 500, 500];
  const zeroVarRawTxns: RawTransactionDoc[] = zeroVarAmounts.map((amt, idx) => ({
    _id: `tx-zerovar-${idx}`,
    type: 'EXPENSE',
    amount: toMinorUnits(amt),
    date: new Date(`2026-08-0${idx + 1}T10:00:00Z`),
    category: 'Subscription',
    accountId: { _id: 'acc1', name: 'Primary Account' },
    description: 'Monthly Sub',
  }));

  const zeroVarDataset = PreprocessingService.process(zeroVarRawTxns);
  const zeroVarBaseline = BaselineService.getOverallExpenseBaseline(zeroVarDataset.transactions);
  assert(zeroVarBaseline.standardDeviation === 0, 'Standard deviation of identical numbers must be 0');
  assert(!isNaN(zeroVarBaseline.mean) && !isNaN(zeroVarBaseline.median), 'Mean & median must not be NaN');

  const zeroVarAnomalies = AnomalyService.detectTransactionAnomalies(
    zeroVarDataset.transactions,
    zeroVarBaseline,
    new Map(),
    '30d-test'
  );
  assert(zeroVarAnomalies.length === 0, 'Identical transactions must not trigger false anomalies or division-by-zero');
  console.log('✅ Test 4 Passed: Zero-variance dataset handled safely without NaN or false alarms.\n');

  // -------------------------------------------------------------
  // Test 5: Weekend Spending Disparity
  // Weekday avg = ₹700/day, Weekend avg = ₹1,050/day -> +50% disparity
  // -------------------------------------------------------------
  console.log('Test 5: Normalized Weekend Spending Disparity');
  const weekdayWeekendAnalysis = {
    weekdayTotal: 3500,
    weekendTotal: 2100,
    weekdayCount: 5,
    weekendCount: 2,
    weekdayAverageDaily: 700,
    weekendAverageDaily: 1050,
    weekendSharePercentage: 37.5,
    weekdayAverageTransaction: 700,
    weekendAverageTransaction: 1050,
    mostActiveType: 'WEEKEND' as const,
    summaryText: 'Weekend spending is 50% higher',
  };

  const weekendInsight = BehavioralInsightService.detectWeekendDisparity(
    weekdayWeekendAnalysis,
    '30d-test'
  );
  assert(weekendInsight !== null, 'Weekend disparity insight must be generated');
  assert(weekendInsight!.percentageChange === 50, `Expected 50% disparity, got ${weekendInsight!.percentageChange}%`);
  console.log('✅ Test 5 Passed: Normalized weekend spending disparity evaluated accurately (+50%).\n');

  // -------------------------------------------------------------
  // Test 6: Savings Rate Shift (50% -> 30% drop)
  // -------------------------------------------------------------
  console.log('Test 6: Savings Rate Shift (50% -> 30% drop)');
  const currentOverview = {
    totalIncome: 50000,
    totalExpenses: 35000,
    netCashFlow: 15000,
    savingsRate: 30,
    transactionCount: 10,
    incomeTransactionCount: 1,
    expenseTransactionCount: 9,
    transferTransactionCount: 0,
    averageTransaction: 3888.89,
    medianTransaction: 3000,
    largestExpense: null,
    smallestExpense: null,
    averageDailySpendActiveDays: 3500,
    averageDailySpendPeriodDays: 1166.67,
    activeSpendingDaysCount: 10,
    totalPeriodDays: 30,
    categoryConcentration: {
      topCategory: 'Housing',
      topCategoryPercentage: 50,
      top3CategoriesPercentage: 80,
      summaryText: 'Concentrated',
    },
  };

  const prevComparison = {
    current: { income: 50000, expenses: 35000, savings: 15000, savingsRate: 30, transactionCount: 10 },
    previous: { income: 50000, expenses: 25000, savings: 25000, savingsRate: 50, transactionCount: 8 },
    changes: { income: 0, expenses: 40, savings: -40, transactionCount: 25 },
  };

  const savingsInsights = TrendInsightService.detectSavingsAndCashFlow(
    currentOverview,
    prevComparison,
    '30d-test'
  );

  const savingsDrop = savingsInsights.find((i) => i.type === 'SAVINGS_RATE_DROP');
  assert(savingsDrop !== undefined, 'Savings rate drop insight must be generated');
  assert(savingsDrop!.previousValue === 50, 'Previous savings rate must be 50%');
  assert(savingsDrop!.currentValue === 30, 'Current savings rate must be 30%');
  assert(savingsDrop!.severity === 'WARNING', '20% drop must be classified as WARNING');
  console.log('✅ Test 6 Passed: Savings rate reduction from 50% to 30% detected as priority warning.\n');

  // -------------------------------------------------------------
  // Test 7: Deterministic Fingerprinting & Deduplication
  // -------------------------------------------------------------
  console.log('Test 7: Deterministic Fingerprinting & Deduplication');
  const generatorInput = {
    userId: 'user-123',
    dataset: outlierDataset,
    prevDataset: outlierDataset,
    overview: currentOverview,
    comparison: prevComparison,
    categories: currentCategories,
    prevCategories: prevCategories,
    weekdayWeekend: weekdayWeekendAnalysis,
    dayOfWeek: [],
    recurringPatterns: [],
    periodKey: '30d-2026-08-01',
  };

  const insights1 = InsightGeneratorService.generateInsights(generatorInput);
  const insights2 = InsightGeneratorService.generateInsights(generatorInput);

  assert(insights1.length === insights2.length, 'Insight counts must be identical on deterministic run');
  for (let i = 0; i < insights1.length; i++) {
    assert(insights1[i].fingerprint === insights2[i].fingerprint, 'Fingerprints must match exactly');
  }

  // Lifecycle dismissal check
  const lifecycleStates = new Map([
    [insights1[0].fingerprint, { status: 'DISMISSED' as const, dismissedAt: new Date() }],
  ]);

  const insightsWithDismissal = InsightGeneratorService.generateInsights({
    ...generatorInput,
    lifecycleStates,
  });

  const dismissedItem = insightsWithDismissal.find((i) => i.fingerprint === insights1[0].fingerprint);
  assert(dismissedItem?.status === 'DISMISSED', 'Persisted dismissal status must be merged');
  console.log('✅ Test 7 Passed: Deterministic fingerprinting and lifecycle state merging verified.\n');

  console.log('🎉 ALL MODULE 5 INTELLIGENCE TESTS PASSED SUCCESSFULLY!');
}

runIntelligenceTests();
