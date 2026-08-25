import { fromMinorUnits } from '@/lib/utils/decimal';
import { Statistics } from '@/lib/utils/statistics';
import type { AnalyticsTransaction } from './preprocessing.service';

export interface CategorySummary {
  category: string;
  totalAmountMinor: number;
  totalAmount: number;
  count: number;
  avgTransaction: number;
  medianTransaction: number;
  percentage: number;
  subcategories: { subcategory: string; amount: number; count: number; percentage: number }[];
}

export interface DescriptiveOverview {
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  savingsRate: number | null;
  transactionCount: number;
  incomeTransactionCount: number;
  expenseTransactionCount: number;
  transferTransactionCount: number;
  averageTransaction: number;
  medianTransaction: number;
  largestExpense: {
    amount: number;
    description: string;
    category: string;
    date: string;
    accountName: string;
  } | null;
  smallestExpense: {
    amount: number;
    description: string;
    category: string;
    date: string;
    accountName: string;
  } | null;
  averageDailySpendActiveDays: number;
  averageDailySpendPeriodDays: number;
  activeSpendingDaysCount: number;
  totalPeriodDays: number;
  categoryConcentration: {
    topCategory: string | null;
    topCategoryPercentage: number;
    top3CategoriesPercentage: number;
    summaryText: string;
  };
}

export const DescriptiveAnalyticsService = {
  /**
   * Compute complete descriptive overview metrics
   */
  calculateOverview(
    transactions: AnalyticsTransaction[],
    startDate: Date,
    endDate: Date
  ): DescriptiveOverview {
    const incomeTxns = transactions.filter((t) => t.type === 'INCOME');
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    const transferTxns = transactions.filter((t) => t.type === 'TRANSFER');

    const totalIncomeMinor = incomeTxns.reduce((sum, t) => sum + t.amount, 0);
    const totalExpensesMinor = expenseTxns.reduce((sum, t) => sum + t.amount, 0);

    const totalIncome = fromMinorUnits(totalIncomeMinor);
    const totalExpenses = fromMinorUnits(totalExpensesMinor);
    const netCashFlow = totalIncome - totalExpenses;

    const savingsRate =
      totalIncome > 0
        ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 1000) / 10
        : null;

    // Transaction size statistics for expenses
    const expenseDisplayAmounts = expenseTxns.map((t) => t.displayAmount);
    const avgExpense = Statistics.mean(expenseDisplayAmounts);
    const medianExpense = Statistics.median(expenseDisplayAmounts);

    // Largest and smallest expense
    let largestExpense: DescriptiveOverview['largestExpense'] = null;
    let smallestExpense: DescriptiveOverview['smallestExpense'] = null;

    if (expenseTxns.length > 0) {
      const sortedByAmount = [...expenseTxns].sort((a, b) => b.amount - a.amount);
      const largest = sortedByAmount[0];
      const smallest = sortedByAmount[sortedByAmount.length - 1];

      largestExpense = {
        amount: largest.displayAmount,
        description: largest.description,
        category: largest.category,
        date: largest.dateString,
        accountName: largest.accountName,
      };

      smallestExpense = {
        amount: smallest.displayAmount,
        description: smallest.description,
        category: smallest.category,
        date: smallest.dateString,
        accountName: smallest.accountName,
      };
    }

    // Active days and period days calculations
    const uniqueSpendingDays = new Set(expenseTxns.map((t) => t.dateString)).size;
    const periodMs = Math.max(1000 * 60 * 60 * 24, endDate.getTime() - startDate.getTime());
    const totalPeriodDays = Math.max(1, Math.round(periodMs / (1000 * 60 * 60 * 24)));

    const averageDailySpendActiveDays =
      uniqueSpendingDays > 0 ? Math.round((totalExpenses / uniqueSpendingDays) * 100) / 100 : 0;
    const averageDailySpendPeriodDays =
      totalPeriodDays > 0 ? Math.round((totalExpenses / totalPeriodDays) * 100) / 100 : 0;

    // Category concentration
    const categoryMap = new Map<string, number>();
    for (const tx of expenseTxns) {
      const current = categoryMap.get(tx.category) || 0;
      categoryMap.set(tx.category, current + tx.displayAmount);
    }

    const sortedCategories = Array.from(categoryMap.entries()).sort((a, b) => b[1] - a[1]);
    const topCategory = sortedCategories[0]?.[0] || null;
    const topCategoryAmount = sortedCategories[0]?.[1] || 0;
    const topCategoryPercentage =
      totalExpenses > 0 ? Math.round((topCategoryAmount / totalExpenses) * 1000) / 10 : 0;

    const top3Amount = sortedCategories.slice(0, 3).reduce((sum, c) => sum + c[1], 0);
    const top3CategoriesPercentage =
      totalExpenses > 0 ? Math.round((top3Amount / totalExpenses) * 1000) / 10 : 0;

    let summaryText = 'No expense transactions recorded.';
    if (sortedCategories.length === 1) {
      summaryText = `All spending (100%) is in ${topCategory}.`;
    } else if (sortedCategories.length > 0) {
      const count = Math.min(3, sortedCategories.length);
      summaryText = `Top ${count} ${count === 1 ? 'category accounts' : 'categories account'} for ${top3CategoriesPercentage}% of total spending.`;
    }

    return {
      totalIncome,
      totalExpenses,
      netCashFlow,
      savingsRate,
      transactionCount: transactions.length,
      incomeTransactionCount: incomeTxns.length,
      expenseTransactionCount: expenseTxns.length,
      transferTransactionCount: transferTxns.length,
      averageTransaction: Math.round(avgExpense * 100) / 100,
      medianTransaction: Math.round(medianExpense * 100) / 100,
      largestExpense,
      smallestExpense,
      averageDailySpendActiveDays,
      averageDailySpendPeriodDays,
      activeSpendingDaysCount: uniqueSpendingDays,
      totalPeriodDays,
      categoryConcentration: {
        topCategory,
        topCategoryPercentage,
        top3CategoriesPercentage,
        summaryText,
      },
    };
  },

  /**
   * Compute comprehensive Category Analysis breakdown with subcategories and rankings
   */
  calculateCategoryBreakdown(transactions: AnalyticsTransaction[]): CategorySummary[] {
    const expenseTxns = transactions.filter((t) => t.type === 'EXPENSE');
    const totalExpenseMinor = expenseTxns.reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = fromMinorUnits(totalExpenseMinor);

    const categoriesMap = new Map<
      string,
      {
        amounts: number[];
        subcategories: Map<string, { amount: number; count: number }>;
      }
    >();

    for (const tx of expenseTxns) {
      const cat = tx.category || 'Other';
      if (!categoriesMap.has(cat)) {
        categoriesMap.set(cat, {
          amounts: [],
          subcategories: new Map(),
        });
      }
      const catData = categoriesMap.get(cat)!;
      catData.amounts.push(tx.displayAmount);

      const subcat = tx.subcategory || 'General';
      const subcatData = catData.subcategories.get(subcat) || { amount: 0, count: 0 };
      subcatData.amount += tx.displayAmount;
      subcatData.count += 1;
      catData.subcategories.set(subcat, subcatData);
    }

    const result: CategorySummary[] = [];

    for (const [category, data] of categoriesMap.entries()) {
      const catTotal = data.amounts.reduce((sum, a) => sum + a, 0);
      const count = data.amounts.length;
      const avg = Statistics.mean(data.amounts);
      const median = Statistics.median(data.amounts);
      const percentage = totalExpense > 0 ? Math.round((catTotal / totalExpense) * 1000) / 10 : 0;

      const subcategories = Array.from(data.subcategories.entries())
        .map(([subcat, sData]) => ({
          subcategory: subcat,
          amount: Math.round(sData.amount * 100) / 100,
          count: sData.count,
          percentage: catTotal > 0 ? Math.round((sData.amount / catTotal) * 1000) / 10 : 0,
        }))
        .sort((a, b) => b.amount - a.amount);

      result.push({
        category,
        totalAmountMinor: Math.round(catTotal * 100),
        totalAmount: Math.round(catTotal * 100) / 100,
        count,
        avgTransaction: Math.round(avg * 100) / 100,
        medianTransaction: Math.round(median * 100) / 100,
        percentage,
        subcategories,
      });
    }

    // Sort by total spending descending
    return result.sort((a, b) => b.totalAmount - a.totalAmount);
  },
};
