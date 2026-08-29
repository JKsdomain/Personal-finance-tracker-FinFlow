import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Statistics } from '../../utils/statistics';
import { fromMinorUnits, toMinorUnits } from '../../utils/decimal';
import { RecurringService } from '../recurring/recurring.service';
import type { BudgetHealthStatus } from '../budgets/budget-analytics.service';
import type { RuleCondition } from '../../db/models/CategoryRule';

// Test Suite: Increment 2 (Phase 1) - Categories, Budgets, & Recurring Cash Flow

describe('Increment 2 (Phase 1): Categories, Budgets, & Recurring Cash Flow', () => {
  // ─────────────────────────────────────────────────────────────────────────────
  // 1. Category Classification & Analytics Math
  // ─────────────────────────────────────────────────────────────────────────────
  describe('Category Classification & Analytics', () => {
    it('calculates essential vs discretionary spending ratios correctly', () => {
      const totalExpenseMinor = 5000000; // ₹50,000
      const essentialMinor = 3500000; // ₹35,000 (Food, Housing, Utilities)
      const discretionaryMinor = 1500000; // ₹15,000 (Entertainment, Shopping)

      const totalExpense = fromMinorUnits(totalExpenseMinor);
      const essential = fromMinorUnits(essentialMinor);
      const discretionary = fromMinorUnits(discretionaryMinor);

      const essentialRatio = Math.round((essential / totalExpense) * 1000) / 10;
      const discretionaryRatio = Math.round((discretionary / totalExpense) * 1000) / 10;

      assert.equal(totalExpense, 50000);
      assert.equal(essential, 35000);
      assert.equal(discretionary, 15000);
      assert.equal(essentialRatio, 70.0);
      assert.equal(discretionaryRatio, 30.0);
      assert.equal(essentialRatio + discretionaryRatio, 100.0);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. Rule Engine Condition Evaluator
  // ─────────────────────────────────────────────────────────────────────────────
  describe('Categorization Rule Matching Engine', () => {
    function testRuleMatch(
      fieldValue: string,
      matchValue: string,
      condition: RuleCondition
    ): boolean {
      const target = fieldValue.toLowerCase().trim();
      const match = matchValue.toLowerCase().trim();

      switch (condition) {
        case 'CONTAINS':
          return target.includes(match);
        case 'EQUALS':
          return target === match;
        case 'STARTS_WITH':
          return target.startsWith(match);
        case 'ENDS_WITH':
          return target.endsWith(match);
        case 'REGEX':
          try {
            return new RegExp(matchValue, 'i').test(fieldValue);
          } catch {
            return false;
          }
        default:
          return false;
      }
    }

    it('matches CONTAINS condition accurately', () => {
      assert.equal(testRuleMatch('Swiggy Instamart Order #9182', 'swiggy', 'CONTAINS'), true);
      assert.equal(testRuleMatch('Zomato Delivery', 'swiggy', 'CONTAINS'), false);
    });

    it('matches EQUALS condition accurately', () => {
      assert.equal(testRuleMatch('NETFLIX', 'netflix', 'EQUALS'), true);
      assert.equal(testRuleMatch('NETFLIX SUBSCRIPTION', 'netflix', 'EQUALS'), false);
    });

    it('matches STARTS_WITH condition accurately', () => {
      assert.equal(testRuleMatch('UBER TRIP Bangalore', 'uber', 'STARTS_WITH'), true);
      assert.equal(testRuleMatch('AUTO UBER TRIP', 'uber', 'STARTS_WITH'), false);
    });

    it('matches ENDS_WITH condition accurately', () => {
      assert.equal(testRuleMatch('Monthly House Rent', 'rent', 'ENDS_WITH'), true);
      assert.equal(testRuleMatch('Rent for House', 'rent', 'ENDS_WITH'), false);
    });

    it('matches REGEX pattern accurately', () => {
      assert.equal(testRuleMatch('ELECTRICITY BILL BESCOM 2026', 'bescom|cesc|tata power', 'REGEX'), true);
      assert.equal(testRuleMatch('GROCERY SUPERMARKET', 'bescom|cesc|tata power', 'REGEX'), false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. Budget Analytics: Velocity, Projections, & Health Classification
  // ─────────────────────────────────────────────────────────────────────────────
  describe('Budget Analytics & Health Classification', () => {
    function computeBudgetHealth(
      budgetAmount: number,
      actualSpent: number,
      daysElapsed: number,
      daysInPeriod = 30
    ): {
      utilizationPercentage: number;
      spendingVelocity: number;
      projectedEndSpend: number;
      healthStatus: BudgetHealthStatus;
    } {
      const utilizationPercentage =
        budgetAmount > 0 ? Math.round((actualSpent / budgetAmount) * 1000) / 10 : 0;
      const daysRemaining = Math.max(0, daysInPeriod - daysElapsed);
      const percentTimeElapsed = Math.round((daysElapsed / daysInPeriod) * 1000) / 10;
      const spendingVelocity =
        daysElapsed > 0 ? Math.round((actualSpent / daysElapsed) * 100) / 100 : 0;
      const projectedEndSpend = Math.round(spendingVelocity * daysInPeriod);

      let healthStatus: BudgetHealthStatus = 'SAFE';
      if (actualSpent > budgetAmount) {
        healthStatus = 'OVER_BUDGET';
      } else if (
        (utilizationPercentage >= 85 && daysRemaining >= 5) ||
        projectedEndSpend >= budgetAmount * 1.15
      ) {
        healthStatus = 'CRITICAL';
      } else if (
        utilizationPercentage > percentTimeElapsed + 10 ||
        projectedEndSpend > budgetAmount * 0.95
      ) {
        healthStatus = 'WARNING';
      } else {
        healthStatus = 'SAFE';
      }

      return {
        utilizationPercentage,
        spendingVelocity,
        projectedEndSpend,
        healthStatus,
      };
    }

    it('classifies OVER_BUDGET when actual spend exceeds allocated budget', () => {
      const res = computeBudgetHealth(10000, 11500, 15, 30);
      assert.equal(res.healthStatus, 'OVER_BUDGET');
      assert.equal(res.utilizationPercentage, 115.0);
    });

    it('classifies CRITICAL when spending is dangerously fast with days remaining', () => {
      // Spent 8,800 out of 10,000 on day 10 (88% used with 20 days remaining)
      const res = computeBudgetHealth(10000, 8800, 10, 30);
      assert.equal(res.healthStatus, 'CRITICAL');
      assert.equal(res.utilizationPercentage, 88.0);
      assert.ok(res.projectedEndSpend > 10000);
    });

    it('classifies WARNING when pacing faster than elapsed month timeframe', () => {
      // Spent 3,500 out of 10,000 on day 10 (35% used on 33% time elapsed, projected 10,500)
      const res = computeBudgetHealth(10000, 3500, 10, 30);
      assert.equal(res.healthStatus, 'WARNING');
      assert.equal(res.utilizationPercentage, 35.0);
      assert.equal(res.projectedEndSpend, 10500);
    });

    it('classifies SAFE when spending is on track and within projection', () => {
      // Spent 3,000 out of 10,000 on day 15 (30% used on 50% time elapsed)
      const res = computeBudgetHealth(10000, 3000, 15, 30);
      assert.equal(res.healthStatus, 'SAFE');
      assert.equal(res.utilizationPercentage, 30.0);
      assert.equal(res.projectedEndSpend, 6000);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. Recurrence Calculation & Next Occurrence Progression
  // ─────────────────────────────────────────────────────────────────────────────
  describe('Recurring Next Occurrence Calculator', () => {
    it('calculates monthly recurrence progression properly', () => {
      const start = new Date(Date.UTC(2026, 0, 15)); // Jan 15, 2026
      const after = new Date(Date.UTC(2026, 2, 1)); // Mar 1, 2026

      const next = RecurringService.calculateNextOccurrence(start, 'MONTHLY', 1, after);
      // Next monthly occurrence on or after Mar 1 should be Mar 15, 2026
      assert.equal(next.getUTCFullYear(), 2026);
      assert.equal(next.getUTCMonth(), 2); // March
      assert.equal(next.getUTCDate(), 15);
    });

    it('calculates weekly recurrence progression properly', () => {
      const start = new Date(Date.UTC(2026, 0, 1)); // Jan 1, 2026 (Thursday)
      const after = new Date(Date.UTC(2026, 0, 10)); // Jan 10, 2026

      const next = RecurringService.calculateNextOccurrence(start, 'WEEKLY', 1, after);
      // Jan 1 + 7 = Jan 8 (< Jan 10) -> +7 = Jan 15
      assert.equal(next.getUTCDate(), 15);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. Cash Flow Burden Ratio Analytics
  // ─────────────────────────────────────────────────────────────────────────────
  describe('Cash Flow Projections & Burden Ratio', () => {
    it('calculates recurring expense burden ratio against recurring income', () => {
      const expectedIncome = 100000; // ₹1,00,000 (Salary)
      const expectedExpenses = 42000; // ₹42,000 (Rent + Utilities + Subs)

      const netExpectedFlow = expectedIncome - expectedExpenses;
      const burdenRatio = Math.round((expectedExpenses / expectedIncome) * 1000) / 10;

      assert.equal(netExpectedFlow, 58000);
      assert.equal(burdenRatio, 42.0);
    });

    it('handles 0 income case safely without NaN or division by zero', () => {
      const expectedIncome = 0;
      const expectedExpenses = 15000;

      const burdenRatio =
        expectedIncome > 0
          ? Math.round((expectedExpenses / expectedIncome) * 1000) / 10
          : expectedExpenses > 0
          ? 100
          : 0;

      assert.equal(burdenRatio, 100);
    });
  });
});
