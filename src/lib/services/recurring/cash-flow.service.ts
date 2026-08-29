import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import RecurringTransaction, { IRecurringTransaction } from '@/lib/db/models/RecurringTransaction';
import { fromMinorUnits } from '@/lib/utils/decimal';

export interface UpcomingCashFlowEvent {
  id: string;
  recurringId: string;
  name: string;
  amount: number;
  type: 'INCOME' | 'EXPENSE';
  categoryName: string;
  accountName: string;
  date: string;
  dateString: string;
  daysUntil: number;
  frequency: string;
  description?: string;
}

export interface CashFlowSummaryResult {
  horizonDays: number;
  expectedIncome: number;
  expectedExpenses: number;
  netExpectedCashFlow: number;
  commitmentsNext7Days: number;
  commitmentsNext30Days: number;
  largestUpcomingCommitment: {
    name: string;
    amount: number;
    date: string;
    category: string;
  } | null;
  daysUntilNextExpense: number | null;
  recurringExpenseBurdenRatio: number; // percentage of recurring expenses vs income
  upcomingEvents: UpcomingCashFlowEvent[];
}

export const CashFlowService = {
  /**
   * Project upcoming cash flow occurrences within a time horizon
   */
  async getUpcomingEvents(
    userId: string,
    daysAhead = 30
  ): Promise<UpcomingCashFlowEvent[]> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const now = new Date();
    const horizonEnd = new Date();
    horizonEnd.setDate(now.getDate() + daysAhead);

    const recurringList = (await RecurringTransaction.find({
      userId: uid,
      status: 'ACTIVE',
    })
      .populate('accountId', 'name type currency')
      .populate('categoryId', 'name color icon')
      .lean()) as unknown as Array<
      IRecurringTransaction & {
        accountId: { name: string; currency?: string };
        categoryId?: { name: string; color?: string; icon?: string };
      }
    >;

    const events: UpcomingCashFlowEvent[] = [];

    for (const item of recurringList) {
      let nextDate = new Date(item.nextExpectedDate);
      const interval = item.interval || 1;
      const amount = fromMinorUnits(item.amount);

      // If nextExpectedDate is in the past, advance it to current or future
      while (nextDate.getTime() < now.getTime() - 86400000) {
        if (item.frequency === 'WEEKLY') nextDate.setDate(nextDate.getDate() + 7 * interval);
        else if (item.frequency === 'MONTHLY') nextDate.setMonth(nextDate.getMonth() + interval);
        else if (item.frequency === 'QUARTERLY') nextDate.setMonth(nextDate.getMonth() + 3 * interval);
        else if (item.frequency === 'YEARLY') nextDate.setFullYear(nextDate.getFullYear() + interval);
      }

      // Generate occurrences up to horizonEnd (and before endDate if present)
      while (
        nextDate.getTime() <= horizonEnd.getTime() &&
        (!item.endDate || nextDate.getTime() <= new Date(item.endDate).getTime())
      ) {
        const diffMs = nextDate.getTime() - now.getTime();
        const daysUntil = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
        const dateStr = nextDate.toISOString().slice(0, 10);

        events.push({
          id: `${item._id.toString()}_${dateStr}`,
          recurringId: item._id.toString(),
          name: item.name,
          amount,
          type: item.type,
          categoryName: item.categoryName || item.categoryId?.name || 'General',
          accountName: item.accountId?.name || 'Primary Account',
          date: nextDate.toISOString(),
          dateString: dateStr,
          daysUntil,
          frequency: item.frequency,
          description: item.description,
        });

        // Advance to next occurrence
        const prev = new Date(nextDate);
        if (item.frequency === 'WEEKLY') nextDate.setDate(nextDate.getDate() + 7 * interval);
        else if (item.frequency === 'MONTHLY') nextDate.setMonth(nextDate.getMonth() + interval);
        else if (item.frequency === 'QUARTERLY') nextDate.setMonth(nextDate.getMonth() + 3 * interval);
        else if (item.frequency === 'YEARLY') nextDate.setFullYear(nextDate.getFullYear() + interval);

        // Guard against infinite loop
        if (nextDate.getTime() <= prev.getTime()) break;
      }
    }

    // Sort chronologically
    events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return events;
  },

  /**
   * Cash Flow Summary and Burden Analytics
   */
  async getCashFlowSummary(
    userId: string,
    daysAhead = 30
  ): Promise<CashFlowSummaryResult> {
    const events = await CashFlowService.getUpcomingEvents(userId, daysAhead);

    let expectedIncome = 0;
    let expectedExpenses = 0;
    let commitmentsNext7Days = 0;
    let commitmentsNext30Days = 0;
    let largestUpcomingCommitment: CashFlowSummaryResult['largestUpcomingCommitment'] = null;
    let daysUntilNextExpense: number | null = null;

    for (const ev of events) {
      if (ev.type === 'INCOME') {
        expectedIncome += ev.amount;
      } else if (ev.type === 'EXPENSE') {
        expectedExpenses += ev.amount;

        if (ev.daysUntil <= 7) commitmentsNext7Days += ev.amount;
        if (ev.daysUntil <= 30) commitmentsNext30Days += ev.amount;

        if (!largestUpcomingCommitment || ev.amount > largestUpcomingCommitment.amount) {
          largestUpcomingCommitment = {
            name: ev.name,
            amount: ev.amount,
            date: ev.dateString,
            category: ev.categoryName,
          };
        }

        if (daysUntilNextExpense === null || ev.daysUntil < daysUntilNextExpense) {
          daysUntilNextExpense = ev.daysUntil;
        }
      }
    }

    const netExpectedCashFlow = Math.round((expectedIncome - expectedExpenses) * 100) / 100;
    const recurringExpenseBurdenRatio =
      expectedIncome > 0
        ? Math.round((expectedExpenses / expectedIncome) * 1000) / 10
        : expectedExpenses > 0
        ? 100
        : 0;

    return {
      horizonDays: daysAhead,
      expectedIncome: Math.round(expectedIncome * 100) / 100,
      expectedExpenses: Math.round(expectedExpenses * 100) / 100,
      netExpectedCashFlow,
      commitmentsNext7Days: Math.round(commitmentsNext7Days * 100) / 100,
      commitmentsNext30Days: Math.round(commitmentsNext30Days * 100) / 100,
      largestUpcomingCommitment,
      daysUntilNextExpense,
      recurringExpenseBurdenRatio,
      upcomingEvents: events,
    };
  },
};
