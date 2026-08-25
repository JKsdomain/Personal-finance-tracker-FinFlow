/**
 * Comprehensive Analytics & Statistics Automated Test Suite
 * Validates mathematical precision, preprocessing, and behavioral analytics
 */

import { Statistics } from '../../utils/statistics';
import { PreprocessingService, type RawTransactionDoc } from '../analytics/preprocessing.service';
import { DescriptiveAnalyticsService } from '../analytics/descriptive.service';
import { TemporalAnalyticsService } from '../analytics/temporal.service';
import { BehavioralAnalyticsService } from '../analytics/behavioral.service';
import { toMinorUnits } from '../../utils/decimal';

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`❌ Assertion Failed: ${message}`);
  }
}

function runTests() {
  console.log('🧪 Starting Module 4 Analytics & Statistics Test Suite...\n');

  // -------------------------------------------------------------
  // Test 1: Statistical Core Functions
  // -------------------------------------------------------------
  console.log('Test 1: Statistical Core Functions');
  const emptyArr: number[] = [];
  assert(Statistics.mean(emptyArr) === 0, 'Mean of empty array must be 0');
  assert(Statistics.median(emptyArr) === 0, 'Median of empty array must be 0');
  assert(Statistics.mode(emptyArr) === null, 'Mode of empty array must be null');
  assert(Statistics.variance(emptyArr) === 0, 'Variance of empty array must be 0');
  assert(Statistics.standardDeviation(emptyArr) === 0, 'Std Dev of empty array must be 0');
  assert(Statistics.percentile(emptyArr, 50) === 0, 'Percentile of empty array must be 0');

  // Single value
  const single = [100];
  assert(Statistics.mean(single) === 100, 'Mean of [100] must be 100');
  assert(Statistics.median(single) === 100, 'Median of [100] must be 100');
  assert(Statistics.variance(single) === 0, 'Variance of single item must be 0');
  assert(Statistics.percentile(single, 90) === 100, 'P90 of single item must be 100');

  // Odd length array: [10, 20, 30, 40, 50]
  const odd = [10, 20, 30, 40, 50];
  assert(Statistics.mean(odd) === 30, 'Mean of [10,20,30,40,50] must be 30');
  assert(Statistics.median(odd) === 30, 'Median of [10,20,30,40,50] must be 30');
  assert(Statistics.variance(odd) === 200, 'Population variance of [10,20,30,40,50] must be 200');
  assert(Math.round(Statistics.standardDeviation(odd) * 100) / 100 === 14.14, 'Std Dev of [10,20,30,40,50] must be ~14.14');

  // Even length array: [10, 20, 30, 40]
  const even = [10, 20, 30, 40];
  assert(Statistics.median(even) === 25, 'Median of [10,20,30,40] must be 25');

  // Quartiles and IQR
  const q = Statistics.quartiles([10, 20, 30, 40, 50, 60, 70, 80]);
  assert(q.q2 === 45, `Median Q2 must be 45, got ${q.q2}`);
  assert(q.iqr > 0, 'IQR must be positive');

  // Moving Average
  const ma = Statistics.movingAverage([10, 20, 30, 40, 50], 3);
  assert(ma[0] === null && ma[1] === null, 'First 2 MA points must be null for window size 3');
  assert(ma[2] === 20, 'MA point 3 must be 20 (avg of 10,20,30)');
  assert(ma[3] === 30, 'MA point 4 must be 30 (avg of 20,30,40)');
  assert(ma[4] === 40, 'MA point 5 must be 40 (avg of 30,40,50)');

  console.log('✅ Test 1 Passed: Core statistics passed all edge cases.\n');

  // -------------------------------------------------------------
  // Test 2: Controlled Prompt Dataset (Section 70 of Prompt)
  // Income: ₹50,000
  // Expenses: ₹2,500 Food, ₹1,500 Transport, ₹5,000 Housing, ₹1,000 Shopping, ₹500 Entertainment (Total = ₹10,500)
  // Transfer: ₹10,000 Account A -> Account B (Must be excluded from income/expenses)
  // -------------------------------------------------------------
  console.log('Test 2: Controlled Financial Dataset (Section 70 of Prompt)');

  const mockTransactions: RawTransactionDoc[] = [
    {
      _id: 'tx1',
      type: 'INCOME',
      amount: toMinorUnits(50000),
      date: new Date('2026-08-01T10:00:00Z'),
      category: 'Salary',
      accountId: { _id: 'acc1', name: 'HDFC Bank' },
      description: 'Monthly Salary',
    },
    {
      _id: 'tx2',
      type: 'EXPENSE',
      amount: toMinorUnits(2500),
      date: new Date('2026-08-02T12:00:00Z'),
      category: 'Food & Dining',
      subcategory: 'Groceries',
      accountId: { _id: 'acc1', name: 'HDFC Bank' },
      description: 'Grocery run',
    },
    {
      _id: 'tx3',
      type: 'EXPENSE',
      amount: toMinorUnits(1500),
      date: new Date('2026-08-03T14:00:00Z'),
      category: 'Transportation',
      subcategory: 'Fuel',
      accountId: { _id: 'acc1', name: 'HDFC Bank' },
      description: 'Petrol',
    },
    {
      _id: 'tx4',
      type: 'EXPENSE',
      amount: toMinorUnits(5000),
      date: new Date('2026-08-05T09:00:00Z'),
      category: 'Housing & Rent',
      accountId: { _id: 'acc1', name: 'HDFC Bank' },
      description: 'Monthly Rent',
    },
    {
      _id: 'tx5',
      type: 'EXPENSE',
      amount: toMinorUnits(1000),
      date: new Date('2026-08-08T16:00:00Z'),
      category: 'Shopping',
      accountId: { _id: 'acc1', name: 'HDFC Bank' },
      description: 'Clothes',
    },
    {
      _id: 'tx6',
      type: 'EXPENSE',
      amount: toMinorUnits(500),
      date: new Date('2026-08-10T19:00:00Z'),
      category: 'Entertainment',
      accountId: { _id: 'acc1', name: 'HDFC Bank' },
      description: 'Movie ticket',
    },
    {
      _id: 'tx7',
      type: 'TRANSFER',
      amount: toMinorUnits(10000),
      date: new Date('2026-08-12T11:00:00Z'),
      category: 'Transfer',
      accountId: { _id: 'acc1', name: 'HDFC Bank' },
      destinationAccountId: { _id: 'acc2', name: 'Savings Pot' },
      description: 'Savings pot transfer',
    },
  ];

  // Preprocessing
  const dataset = PreprocessingService.process(mockTransactions);
  assert(dataset.dataQuality.validRecords === 7, `Valid records must be 7, got ${dataset.dataQuality.validRecords}`);
  assert(dataset.dataQuality.excludedRecords === 0, 'Excluded records must be 0');
  assert(dataset.incomeTransactions.length === 1, 'Income transactions count must be 1');
  assert(dataset.expenseTransactions.length === 5, 'Expense transactions count must be 5');
  assert(dataset.transferTransactions.length === 1, 'Transfer transactions count must be 1');

  // Descriptive Overview
  const startDate = new Date('2026-08-01T00:00:00Z');
  const endDate = new Date('2026-08-31T23:59:59Z');
  const overview = DescriptiveAnalyticsService.calculateOverview(dataset.transactions, startDate, endDate);

  assert(overview.totalIncome === 50000, `Income must be ₹50,000, got ₹${overview.totalIncome}`);
  assert(overview.totalExpenses === 10500, `Expenses must be ₹10,500, got ₹${overview.totalExpenses}`);
  assert(overview.netCashFlow === 39500, `Savings must be ₹39,500, got ₹${overview.netCashFlow}`);
  assert(overview.savingsRate === 79, `Savings Rate must be 79%, got ${overview.savingsRate}%`);
  assert(overview.largestExpense?.amount === 5000, 'Largest expense must be ₹5,000 (Housing)');
  assert(overview.smallestExpense?.amount === 500, 'Smallest expense must be ₹500 (Entertainment)');
  assert(overview.activeSpendingDaysCount === 5, 'Active spending days count must be 5');

  console.log('✅ Test 2 Passed: Controlled dataset produced exact expected totals (Income ₹50k, Expense ₹10.5k, Savings ₹39.5k, Savings Rate 79%, Transfer excluded).\n');

  // -------------------------------------------------------------
  // Test 3: Category Breakdown & Concentration
  // -------------------------------------------------------------
  console.log('Test 3: Category Breakdown & Concentration');
  const categories = DescriptiveAnalyticsService.calculateCategoryBreakdown(dataset.transactions);
  assert(categories.length === 5, `Expected 5 categories, got ${categories.length}`);
  assert(categories[0].category === 'Housing & Rent', 'Top category must be Housing & Rent');
  assert(categories[0].totalAmount === 5000, 'Housing & Rent total must be ₹5,000');
  assert(Math.round(categories[0].percentage * 10) / 10 === 47.6, `Housing % should be ~47.6%, got ${categories[0].percentage}%`);

  // Subcategory check for Food
  const foodCat = categories.find((c) => c.category === 'Food & Dining');
  assert(foodCat !== undefined, 'Food category must exist');
  assert(foodCat!.subcategories.length === 1 && foodCat!.subcategories[0].subcategory === 'Groceries', 'Food subcategory must be Groceries');

  console.log('✅ Test 3 Passed: Category breakdown and subcategories calculated correctly.\n');

  // -------------------------------------------------------------
  // Test 4: Temporal & Behavioral Analysis
  // -------------------------------------------------------------
  console.log('Test 4: Temporal & Behavioral Analysis');
  const weekdayWeekend = TemporalAnalyticsService.calculateWeekdayVsWeekend(dataset.transactions, startDate, endDate);
  assert(weekdayWeekend.weekdayTotal > 0, 'Weekday total must be > 0');

  const dayOfWeek = TemporalAnalyticsService.calculateDayOfWeekDistribution(dataset.transactions);
  assert(dayOfWeek.length === 7, 'Day of week distribution must contain 7 days');

  const dist = BehavioralAnalyticsService.calculateDistribution(dataset.transactions);
  assert(dist.count === 5, 'Distribution count must be 5');
  assert(dist.mean === 2100, `Mean expense must be 2100 (10500/5), got ${dist.mean}`);
  assert(dist.minimum === 500, 'Min must be 500');
  assert(dist.maximum === 5000, 'Max must be 5000');

  const { profile, features } = BehavioralAnalyticsService.calculateBehavioralProfile(dataset.transactions, startDate, endDate);
  assert(profile.highestSpendingCategory === 'Housing & Rent', 'Highest spending category in profile must be Housing & Rent');
  assert(features.largestExpenseAmount === 5000, 'Largest expense feature must be 5000');

  console.log('✅ Test 4 Passed: Temporal, distribution, and behavioral features generated successfully.\n');

  console.log('🎉 ALL TESTS COMPLETED SUCCESSFULLY!');
}

runTests();
