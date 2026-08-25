import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Transaction from '@/lib/db/models/Transaction';
import Account from '@/lib/db/models/Account';
import { fromMinorUnits } from '@/lib/utils/decimal';
import { getPeriodDateRange } from '@/lib/utils/format';

export const DashboardService = {
  /**
   * Main dashboard overview — all metrics for the period
   */
  async getOverview(userId: string, period: string) {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const { from, to } = getPeriodDateRange(period);

    // Current period transactions
    const currentPeriodTxns = await Transaction.aggregate([
      {
        $match: {
          userId: uid,
          isDeleted: false,
          date: { $gte: from, $lte: to },
        },
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    // Previous period (for comparison)
    const prevTo = new Date(from.getTime() - 1);
    const periodMs = to.getTime() - from.getTime();
    const prevFrom = new Date(prevTo.getTime() - periodMs);

    const prevPeriodTxns = await Transaction.aggregate([
      {
        $match: {
          userId: uid,
          isDeleted: false,
          date: { $gte: prevFrom, $lte: prevTo },
        },
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
        },
      },
    ]);

    // Total balance from all active accounts
    const accountBalances = await Account.aggregate([
      { $match: { userId: uid, isActive: true } },
      { $group: { _id: null, total: { $sum: '$currentBalance' } } },
    ]);

    // Extract values
    const toMap = (arr: { _id: string; total: number }[]) =>
      arr.reduce((acc, item) => ({ ...acc, [item._id]: item.total }), {} as Record<string, number>);

    const curr = toMap(currentPeriodTxns);
    const prev = toMap(prevPeriodTxns);

    const incomeMinor = curr['INCOME'] || 0;
    const expenseMinor = curr['EXPENSE'] || 0;
    const prevIncomeMinor = prev['INCOME'] || 0;
    const prevExpenseMinor = prev['EXPENSE'] || 0;

    const income = fromMinorUnits(incomeMinor);
    const expenses = fromMinorUnits(expenseMinor);
    const savings = income - expenses;
    const savingsRate = income > 0 ? (savings / income) * 100 : null;

    const prevIncome = fromMinorUnits(prevIncomeMinor);
    const prevExpenses = fromMinorUnits(prevExpenseMinor);

    const pctChange = (curr: number, prev: number) =>
      prev > 0 ? ((curr - prev) / prev) * 100 : null;

    const totalBalance = fromMinorUnits(accountBalances[0]?.total || 0);

    return {
      totalBalance,
      income,
      expenses,
      savings,
      savingsRate,
      comparison: {
        income: pctChange(income, prevIncome),
        expenses: pctChange(expenses, prevExpenses),
        savings: pctChange(savings, prevIncome - prevExpenses),
      },
    };
  },

  /**
   * Income vs expense trend over time
   */
  async getTrends(userId: string, period: string) {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const { from, to } = getPeriodDateRange(period);

    // Determine grouping granularity
    let dateFormat: string;
    let granularity: string;
    const days = (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24);

    if (days <= 7) {
      dateFormat = '%Y-%m-%d';
      granularity = 'day';
    } else if (days <= 90) {
      dateFormat = '%Y-%m-%d';
      granularity = 'day';
    } else {
      dateFormat = '%Y-%m';
      granularity = 'month';
    }

    const trends = await Transaction.aggregate([
      {
        $match: {
          userId: uid,
          isDeleted: false,
          type: { $in: ['INCOME', 'EXPENSE'] },
          date: { $gte: from, $lte: to },
        },
      },
      {
        $group: {
          _id: {
            period: { $dateToString: { format: dateFormat, date: '$date' } },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.period': 1 } },
    ]);

    // Build a unified chart dataset
    const periodMap = new Map<string, { period: string; income: number; expenses: number }>();

    for (const item of trends) {
      const key = item._id.period;
      if (!periodMap.has(key)) {
        periodMap.set(key, { period: key, income: 0, expenses: 0 });
      }
      const entry = periodMap.get(key)!;
      if (item._id.type === 'INCOME') {
        entry.income = fromMinorUnits(item.total);
      } else {
        entry.expenses = fromMinorUnits(item.total);
      }
    }

    return {
      data: Array.from(periodMap.values()),
      granularity,
    };
  },

  /**
   * Spending by category breakdown
   */
  async getCategories(userId: string, period: string) {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const { from, to } = getPeriodDateRange(period);

    const categories = await Transaction.aggregate([
      {
        $match: {
          userId: uid,
          isDeleted: false,
          type: 'EXPENSE',
          date: { $gte: from, $lte: to },
        },
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    const totalExpense = categories.reduce((sum, c) => sum + c.total, 0);

    return categories.map((c) => ({
      category: c._id || 'Other',
      amount: fromMinorUnits(c.total),
      count: c.count,
      percentage: totalExpense > 0 ? (c.total / totalExpense) * 100 : 0,
    }));
  },

  /**
   * Account balances overview
   */
  async getAccountsOverview(userId: string) {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const accounts = await Account.find({ userId: uid, isActive: true })
      .sort({ currentBalance: -1 })
      .lean();

    return accounts.map((acc) => ({
      ...acc,
      currentBalanceDisplay: fromMinorUnits(acc.currentBalance),
    }));
  },

  /**
   * Recent transactions for dashboard widget
   */
  async getRecentTransactions(userId: string, limit = 8) {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    return Transaction.find({ userId: uid, isDeleted: false })
      .sort({ date: -1 })
      .limit(limit)
      .populate('accountId', 'name type currency')
      .lean();
  },
};
