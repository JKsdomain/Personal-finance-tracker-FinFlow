import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Transaction, { ITransaction } from '@/lib/db/models/Transaction';
import RecurringSuggestion, { IRecurringSuggestion } from '@/lib/db/models/RecurringSuggestion';
import RecurringTransaction, {
  IRecurringTransaction,
  RecurrenceFrequency,
} from '@/lib/db/models/RecurringTransaction';
import Account from '@/lib/db/models/Account';
import Category from '@/lib/db/models/Category';
import { Errors } from '@/lib/utils/errors';
import { Statistics } from '@/lib/utils/statistics';
import { fromMinorUnits } from '@/lib/utils/decimal';

function normalizeMerchantDescription(desc: string): string {
  if (!desc) return '';
  return desc
    .toLowerCase()
    .replace(/[.*#_\-/\\+]/g, ' ')
    .replace(/\b(com|in|org|net|pvt|ltd|inc|llc|bill|payment|sub|subscription|paytm|upi)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const RecurrenceDetectionEngine = {
  /**
   * Run analytical recurrence detection across user transaction history
   */
  async detectRecurrence(userId: string): Promise<IRecurringSuggestion[]> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const txns = await Transaction.find({
      userId: uid,
      type: { $in: ['EXPENSE', 'INCOME'] },
      isDeleted: false,
    })
      .sort({ date: 1 })
      .lean();

    if (txns.length < 2) {
      return (await RecurringSuggestion.find({ userId: uid, status: 'PENDING' })
        .sort({ confidenceScore: -1 })
        .lean()) as unknown as IRecurringSuggestion[];
    }

    // Group transactions by normalized merchant
    const merchantGroups = new Map<string, typeof txns>();
    for (const tx of txns) {
      const norm = normalizeMerchantDescription(tx.description);
      const key = `${tx.type}_${norm}`;
      if (!norm) continue;

      if (!merchantGroups.has(key)) {
        merchantGroups.set(key, []);
      }
      merchantGroups.get(key)!.push(tx);
    }

    const detectedSuggestions: Array<{
      merchantGroup: string;
      sampleDescription: string;
      estimatedAmount: number;
      type: 'INCOME' | 'EXPENSE';
      suggestedCategoryId?: mongoose.Types.ObjectId;
      suggestedCategoryName?: string;
      suggestedAccountId?: mongoose.Types.ObjectId;
      suggestedAccountName?: string;
      frequency: RecurrenceFrequency;
      estimatedIntervalDays: number;
      confidenceScore: number;
      occurrences: number;
      firstDate: Date;
      lastDate: Date;
      nextExpectedDate: Date;
      explanation: string[];
    }> = [];

    for (const [key, group] of merchantGroups.entries()) {
      if (group.length < 2) continue;

      const type = group[0].type as 'INCOME' | 'EXPENSE';
      const rawDescriptions = group.map((t) => t.description);
      const sampleDescription = rawDescriptions[0];
      const normMerchant = key.split('_')[1];

      // 1. Amount Consistency Analysis
      const amounts = group.map((t) => t.amount);
      const medianAmount = Statistics.median(amounts);
      const meanAmount = Statistics.mean(amounts);
      const stdDev = Statistics.standardDeviation(amounts, amounts.length > 1);
      const cv = meanAmount > 0 ? stdDev / meanAmount : 0; // Coefficient of variation

      let amountScore = 0;
      let amountExplanation = '';
      if (stdDev === 0) {
        amountScore = 35;
        amountExplanation = `Exact fixed amount match of ₹${fromMinorUnits(medianAmount).toLocaleString('en-IN')}.`;
      } else if (cv <= 0.08) {
        amountScore = 30;
        amountExplanation = `Near-identical amounts averaging ~₹${fromMinorUnits(medianAmount).toLocaleString('en-IN')}.`;
      } else if (cv <= 0.2) {
        amountScore = 20;
        amountExplanation = `Consistent variable bill amounts (~₹${fromMinorUnits(medianAmount).toLocaleString('en-IN')}).`;
      } else {
        amountScore = 5;
        amountExplanation = 'Significant amount variability.';
      }

      // 2. Date Interval Regularity Analysis
      const sortedDates = group.map((t) => new Date(t.date).getTime()).sort((a, b) => a - b);
      const intervals: number[] = [];
      for (let i = 1; i < sortedDates.length; i++) {
        const diffDays = Math.round((sortedDates[i] - sortedDates[i - 1]) / (1000 * 60 * 60 * 24));
        intervals.push(diffDays);
      }

      const medianInterval = Statistics.median(intervals);
      let frequency: RecurrenceFrequency = 'MONTHLY';
      let intervalScore = 0;
      let intervalExplanation = '';

      if (medianInterval >= 5 && medianInterval <= 10) {
        frequency = 'WEEKLY';
        intervalScore = 35;
        intervalExplanation = `Consistent weekly cadence (~${medianInterval} days between occurrences).`;
      } else if (medianInterval >= 25 && medianInterval <= 35) {
        frequency = 'MONTHLY';
        intervalScore = 35;
        intervalExplanation = `Consistent monthly cadence (~${medianInterval} days between occurrences).`;
      } else if (medianInterval >= 75 && medianInterval <= 105) {
        frequency = 'QUARTERLY';
        intervalScore = 30;
        intervalExplanation = `Quarterly cadence (~${medianInterval} days between occurrences).`;
      } else if (medianInterval >= 330 && medianInterval <= 400) {
        frequency = 'YEARLY';
        intervalScore = 30;
        intervalExplanation = `Yearly cadence (~${medianInterval} days).`;
      } else {
        // Irregular interval
        intervalScore = 5;
        intervalExplanation = `Irregular time intervals (${medianInterval} days median).`;
      }

      // 3. Occurrence Count Factor
      const occurrenceScore = Math.min(30, group.length * 8);

      // Total Confidence Score (0-100)
      const confidenceScore = Math.min(99, Math.round(amountScore + intervalScore + occurrenceScore * 0.8));

      // Minimum criteria: score >= 60 and intervalScore >= 25
      if (confidenceScore >= 60 && intervalScore >= 25) {
        const firstDate = new Date(sortedDates[0]);
        const lastDate = new Date(sortedDates[sortedDates.length - 1]);

        // Next expected date from last occurrence
        const nextExpectedDate = new Date(lastDate);
        if (frequency === 'WEEKLY') nextExpectedDate.setDate(nextExpectedDate.getDate() + 7);
        else if (frequency === 'MONTHLY') nextExpectedDate.setMonth(nextExpectedDate.getMonth() + 1);
        else if (frequency === 'QUARTERLY') nextExpectedDate.setMonth(nextExpectedDate.getMonth() + 3);
        else if (frequency === 'YEARLY') nextExpectedDate.setFullYear(nextExpectedDate.getFullYear() + 1);

        // Best category and account guess from group
        const latestTx = group[group.length - 1];
        const categoryName = latestTx.category || (type === 'INCOME' ? 'Salary' : 'Other Expense');

        detectedSuggestions.push({
          merchantGroup: normMerchant,
          sampleDescription,
          estimatedAmount: medianAmount,
          type,
          suggestedCategoryName: categoryName,
          suggestedAccountId: latestTx.accountId as unknown as mongoose.Types.ObjectId,
          frequency,
          estimatedIntervalDays: medianInterval,
          confidenceScore,
          occurrences: group.length,
          firstDate,
          lastDate,
          nextExpectedDate,
          explanation: [
            `${group.length} occurrences observed between ${firstDate.toISOString().slice(0, 10)} and ${lastDate.toISOString().slice(0, 10)}.`,
            intervalExplanation,
            amountExplanation,
          ],
        });
      }
    }

    // Upsert detected suggestions
    for (const det of detectedSuggestions) {
      await RecurringSuggestion.findOneAndUpdate(
        {
          userId: uid,
          merchantGroup: det.merchantGroup,
          frequency: det.frequency,
        },
        {
          $set: {
            sampleDescription: det.sampleDescription,
            estimatedAmount: det.estimatedAmount,
            type: det.type,
            suggestedCategoryName: det.suggestedCategoryName,
            suggestedAccountId: det.suggestedAccountId,
            estimatedIntervalDays: det.estimatedIntervalDays,
            confidenceScore: det.confidenceScore,
            occurrences: det.occurrences,
            firstDate: det.firstDate,
            lastDate: det.lastDate,
            nextExpectedDate: det.nextExpectedDate,
            explanation: det.explanation,
          },
          $setOnInsert: {
            status: 'PENDING',
          },
        },
        { upsert: true }
      );
    }

    return (await RecurringSuggestion.find({ userId: uid, status: 'PENDING' })
      .sort({ confidenceScore: -1 })
      .lean()) as unknown as IRecurringSuggestion[];
  },

  /**
   * Confirm suggestion: converts into active RecurringTransaction
   */
  async confirmSuggestion(
    userId: string,
    suggestionId: string,
    overrides: { name?: string; amount?: number; categoryId?: string; accountId?: string } = {}
  ): Promise<IRecurringTransaction> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const suggestion = await RecurringSuggestion.findOne({ _id: suggestionId, userId: uid });
    if (!suggestion) throw Errors.notFound('Suggestion');

    // Find account
    const accountId = overrides.accountId || suggestion.suggestedAccountId?.toString();
    const account = accountId
      ? await Account.findOne({ _id: new mongoose.Types.ObjectId(accountId), userId: uid })
      : await Account.findOne({ userId: uid, isActive: true });

    if (!account) throw Errors.notFound('Account');

    // Find category
    let categoryName = suggestion.suggestedCategoryName || 'Other Expense';
    let categoryIdObj: mongoose.Types.ObjectId | undefined = undefined;

    if (overrides.categoryId) {
      const cat = await Category.findOne({ _id: new mongoose.Types.ObjectId(overrides.categoryId), userId: uid });
      if (cat) {
        categoryName = cat.name;
        categoryIdObj = cat._id;
      }
    } else {
      const cat = await Category.findOne({ userId: uid, name: categoryName });
      if (cat) categoryIdObj = cat._id;
    }

    const recurringAmount =
      overrides.amount !== undefined ? overrides.amount : suggestion.estimatedAmount;

    // Create recurring transaction
    const recurring = await RecurringTransaction.create({
      userId: uid,
      name: overrides.name || suggestion.sampleDescription,
      amount: recurringAmount,
      currency: account.currency || 'INR',
      type: suggestion.type,
      categoryId: categoryIdObj,
      categoryName,
      accountId: account._id,
      frequency: suggestion.frequency,
      interval: 1,
      startDate: suggestion.firstDate,
      nextExpectedDate: suggestion.nextExpectedDate,
      description: suggestion.sampleDescription,
      status: 'ACTIVE',
      isAutoDetected: true,
      detectionConfidence: suggestion.confidenceScore,
      lastDetectedDate: new Date(),
    });

    // Mark suggestion as CONFIRMED
    suggestion.status = 'CONFIRMED';
    await suggestion.save();

    return recurring;
  },

  /**
   * Reject suggestion
   */
  async rejectSuggestion(userId: string, suggestionId: string): Promise<boolean> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const suggestion = await RecurringSuggestion.findOne({ _id: suggestionId, userId: uid });
    if (!suggestion) throw Errors.notFound('Suggestion');

    suggestion.status = 'REJECTED';
    await suggestion.save();
    return true;
  },

  /**
   * Ignore suggestion
   */
  async ignoreSuggestion(userId: string, suggestionId: string): Promise<boolean> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const suggestion = await RecurringSuggestion.findOne({ _id: suggestionId, userId: uid });
    if (!suggestion) throw Errors.notFound('Suggestion');

    suggestion.status = 'IGNORED';
    await suggestion.save();
    return true;
  },
};
