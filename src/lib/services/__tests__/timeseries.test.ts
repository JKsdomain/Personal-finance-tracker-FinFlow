import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { TimeSeriesService } from '../analytics/time-series.service';
import { RollingStatisticsService } from '../analytics/rolling-statistics.service';
import { GrowthAnalysisService, calculateSafeGrowthRate, classifyTrajectory } from '../analytics/growth-analysis.service';
import { VolatilityService, classifyVolatility } from '../analytics/volatility.service';
import { SeasonalityService } from '../analytics/seasonality.service';
import { SpendingMomentumService } from '../analytics/spending-momentum.service';
import type { AnalyticsTransaction } from '../analytics/preprocessing.service';

describe('Module 9: Advanced Time-Series & Trend Analytics Engine', () => {
  const sampleTransactions: AnalyticsTransaction[] = [
    {
      transactionId: 'tx1',
      date: new Date('2026-08-01T10:00:00Z'),
      dateString: '2026-08-01',
      timestamp: new Date('2026-08-01T10:00:00Z').getTime(),
      weekday: 'Saturday',
      weekdayIndex: 6,
      isoWeekday: 6,
      isWeekend: true,
      month: '2026-08',
      monthName: 'Aug',
      year: 2026,
      day: 1,
      week: 31,
      type: 'EXPENSE',
      amount: 500000, // ₹5,000.00
      displayAmount: 5000,
      signedAmount: -5000,
      category: 'Food',
      subcategory: '',
      description: 'Grocery store',
      accountId: 'acc1',
      accountName: 'Checking',
      paymentMethod: 'UPI',
    },
    {
      transactionId: 'tx2',
      date: new Date('2026-08-03T10:00:00Z'),
      dateString: '2026-08-03',
      timestamp: new Date('2026-08-03T10:00:00Z').getTime(),
      weekday: 'Monday',
      weekdayIndex: 1,
      isoWeekday: 1,
      isWeekend: false,
      month: '2026-08',
      monthName: 'Aug',
      year: 2026,
      day: 3,
      week: 31,
      type: 'EXPENSE',
      amount: 200000, // ₹2,000.00
      displayAmount: 2000,
      signedAmount: -2000,
      category: 'Transport',
      subcategory: '',
      description: 'Fuel',
      accountId: 'acc1',
      accountName: 'Checking',
      paymentMethod: 'CARD',
    },
    {
      transactionId: 'tx3',
      date: new Date('2026-08-05T10:00:00Z'),
      dateString: '2026-08-05',
      timestamp: new Date('2026-08-05T10:00:00Z').getTime(),
      weekday: 'Wednesday',
      weekdayIndex: 3,
      isoWeekday: 3,
      isWeekend: false,
      month: '2026-08',
      monthName: 'Aug',
      year: 2026,
      day: 5,
      week: 32,
      type: 'INCOME',
      amount: 2000000, // ₹20,000.00
      displayAmount: 20000,
      signedAmount: 20000,
      category: 'Salary',
      subcategory: '',
      description: 'Monthly Salary Part 1',
      accountId: 'acc1',
      accountName: 'Checking',
      paymentMethod: 'TRANSFER',
    },
  ];

  test('TimeSeriesService generates zero-filled buckets for missing dates', () => {
    const startDate = new Date('2026-08-01T00:00:00Z');
    const endDate = new Date('2026-08-05T23:59:59Z');

    const result = TimeSeriesService.generateTimeSeries(
      sampleTransactions,
      startDate,
      endDate,
      'daily'
    );

    // Should generate 5 days: Aug 1, 2, 3, 4, 5
    assert.equal(result.totalPeriods, 5);

    // Aug 2 and Aug 4 have 0 transactions
    const aug2 = result.points.find((p) => p.periodKey === '2026-08-02');
    assert.ok(aug2);
    assert.equal(aug2.expenses, 0);
    assert.equal(aug2.income, 0);
    assert.equal(aug2.transactionCount, 0);

    // Aug 1 has ₹5,000 expense
    const aug1 = result.points.find((p) => p.periodKey === '2026-08-01');
    assert.ok(aug1);
    assert.equal(aug1.expenses, 5000);

    // Aug 5 has ₹20,000 income
    const aug5 = result.points.find((p) => p.periodKey === '2026-08-05');
    assert.ok(aug5);
    assert.equal(aug5.income, 20000);
    assert.equal(aug5.netCashFlow, 20000);
  });

  test('RollingStatisticsService calculates moving averages correctly', () => {
    const startDate = new Date('2026-08-01T00:00:00Z');
    const endDate = new Date('2026-08-07T23:59:59Z');

    const timeSeries = TimeSeriesService.generateTimeSeries(
      sampleTransactions,
      startDate,
      endDate,
      'daily'
    );

    const rolling = RollingStatisticsService.calculateRollingAverages(timeSeries.points, 3);
    assert.equal(rolling.windowSize, 3);
    assert.equal(rolling.points.length, 7);

    // Point 3 (Aug 3) includes Aug 1 (5000), Aug 2 (0), Aug 3 (2000) => avg = 7000 / 3 = 2333.33
    const p3 = rolling.points[2];
    assert.equal(p3.actualExpense, 2000);
    assert.ok(p3.rollingAverageExpense !== null && p3.rollingAverageExpense > 2300 && p3.rollingAverageExpense < 2400);
  });

  test('GrowthAnalysisService safely computes growth without division by zero', () => {
    // 0 previous, 5000 current => returns null (new activity), not Infinity
    const growthFromZero = calculateSafeGrowthRate(5000, 0);
    assert.equal(growthFromZero, null);

    // 1000 previous, 1500 current => +50%
    const positiveGrowth = calculateSafeGrowthRate(1500, 1000);
    assert.equal(positiveGrowth, 50);

    // 2000 previous, 1500 current => -25%
    const negativeGrowth = calculateSafeGrowthRate(1500, 2000);
    assert.equal(negativeGrowth, -25);

    // Trajectory classifications
    assert.equal(classifyTrajectory(30), 'STRONGLY_INCREASING');
    assert.equal(classifyTrajectory(15), 'INCREASING');
    assert.equal(classifyTrajectory(2), 'STABLE');
    assert.equal(classifyTrajectory(-10), 'DECREASING');
    assert.equal(classifyTrajectory(-35), 'STRONGLY_DECREASING');
  });

  test('VolatilityService measures Coefficient of Variation and classifications', () => {
    assert.equal(classifyVolatility(0.15), 'LOW');
    assert.equal(classifyVolatility(0.45), 'MODERATE');
    assert.equal(classifyVolatility(0.85), 'HIGH');
  });

  test('SeasonalityService enforces data sufficiency requirements', () => {
    // With only August data (1 month), hasSufficientData must be false
    const seasonality = SeasonalityService.analyzeSeasonality(sampleTransactions);
    assert.equal(seasonality.hasSufficientData, false);
    assert.equal(seasonality.confidence, 'LOW');
    assert.ok(seasonality.dataSufficiencyMessage.includes('At least 6–12 months'));
  });

  test('SpendingMomentumService evaluates recent 30-day velocity', () => {
    const momentum = SpendingMomentumService.calculateMomentum(sampleTransactions);
    assert.ok(momentum);
    assert.ok(typeof momentum.recent30dTotalExpense === 'number');
    assert.ok(['INCREASING', 'STABLE', 'DECREASING'].includes(momentum.totalDirection));
  });
});
