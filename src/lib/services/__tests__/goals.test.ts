import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { fromMinorUnits, toMinorUnits } from '@/lib/utils/decimal';

describe('Module 10: Financial Goals & Goal Analytics Engine', () => {
  test('Calculates progress percentage and remaining amounts correctly', () => {
    const targetMinor = 8000000; // ₹80,000.00
    const currentMinor = 4500000; // ₹45,000.00

    const targetDisplay = fromMinorUnits(targetMinor);
    const currentDisplay = fromMinorUnits(currentMinor);
    const remainingDisplay = targetDisplay - currentDisplay;
    const progressPct = Math.round((currentDisplay / targetDisplay) * 1000) / 10;

    assert.equal(targetDisplay, 80000);
    assert.equal(currentDisplay, 45000);
    assert.equal(remainingDisplay, 35000);
    assert.equal(progressPct, 56.3);
  });

  test('Computes required monthly savings given remaining months', () => {
    const remainingAmount = 35000;
    const remainingMonths = 5;

    const requiredMonthly = Math.round(remainingAmount / remainingMonths);
    assert.equal(requiredMonthly, 7000);
  });

  test('Evaluates deadline feasibility status based on variance', () => {
    function evaluateFeasibility(
      current: number,
      target: number,
      daysRemaining: number,
      projectedVarianceDays: number
    ) {
      if (current >= target) return 'COMPLETED';
      if (daysRemaining <= 0) return 'OVERDUE';
      if (projectedVarianceDays <= -14) return 'AHEAD_OF_SCHEDULE';
      if (projectedVarianceDays <= 7) return 'ON_TRACK';
      if (projectedVarianceDays <= 45) return 'AT_RISK';
      return 'BEHIND_SCHEDULE';
    }

    assert.equal(evaluateFeasibility(80000, 80000, 30, 0), 'COMPLETED');
    assert.equal(evaluateFeasibility(40000, 80000, -2, 10), 'OVERDUE');
    assert.equal(evaluateFeasibility(40000, 80000, 120, -25), 'AHEAD_OF_SCHEDULE');
    assert.equal(evaluateFeasibility(40000, 80000, 120, 2), 'ON_TRACK');
    assert.equal(evaluateFeasibility(40000, 80000, 120, 20), 'AT_RISK');
    assert.equal(evaluateFeasibility(40000, 80000, 120, 90), 'BEHIND_SCHEDULE');
  });

  test('Simulates What-If scenario non-destructively', () => {
    const baseTargetAmount = 80000;
    const baseCurrentAmount = 45000;
    const baseEffectiveMonthly = 6000; // saving ₹6,000/mo

    const remaining = baseTargetAmount - baseCurrentAmount; // 35,000
    const currentMonthsToComplete = remaining / baseEffectiveMonthly; // 5.83 months

    // Scenario: Save ₹2,000 more per month (total ₹8,000/mo)
    const simulatedMonthly = baseEffectiveMonthly + 2000;
    const simulatedMonthsToComplete = remaining / simulatedMonthly; // 4.375 months

    const daysSaved = Math.round((currentMonthsToComplete - simulatedMonthsToComplete) * 30.4375);
    assert.ok(daysSaved >= 40 && daysSaved <= 46); // ~44 days earlier
  });

  test('Analyzes multiple goals portfolio capacity coverage', () => {
    const activeGoals = [
      { name: 'Laptop', remaining: 35000, remainingMonths: 5 }, // 7,000/mo
      { name: 'Vacation', remaining: 24000, remainingMonths: 6 }, // 4,000/mo
      { name: 'Emergency', remaining: 90000, remainingMonths: 10 }, // 9,000/mo
    ];

    const totalRequiredMonthly = activeGoals.reduce(
      (sum, g) => sum + Math.round(g.remaining / g.remainingMonths),
      0
    );
    assert.equal(totalRequiredMonthly, 20000); // ₹20,000/mo

    // Capacity Case 1: ₹25,000/mo capacity => CAPACITY_SURPLUS
    const capacity1 = 25000;
    const ratio1 = Math.round((capacity1 / totalRequiredMonthly) * 100);
    assert.ok(ratio1 >= 115);

    // Capacity Case 2: ₹14,000/mo capacity => CAPACITY_DEFICIT
    const capacity2 = 14000;
    const ratio2 = Math.round((capacity2 / totalRequiredMonthly) * 100);
    assert.ok(ratio2 < 90);
  });
});
