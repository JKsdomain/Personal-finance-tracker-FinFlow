import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import RecurringTransaction, {
  IRecurringTransaction,
  RecurrenceFrequency,
  RecurrenceStatus,
} from '@/lib/db/models/RecurringTransaction';
import Account from '@/lib/db/models/Account';
import Category from '@/lib/db/models/Category';
import { Errors } from '@/lib/utils/errors';
import { toMinorUnits } from '@/lib/utils/decimal';
import type { RecurringCreateInput, RecurringUpdateInput } from '@/lib/validation/recurring.schema';

export const RecurringService = {
  /**
   * Advance a date to the next occurrence based on frequency and interval
   */
  calculateNextOccurrence(
    startDate: Date,
    frequency: RecurrenceFrequency,
    interval = 1,
    afterDate = new Date()
  ): Date {
    const current = new Date(startDate);
    const targetTimestamp = afterDate.getTime();

    // If initial start date is in the future, return it
    if (current.getTime() >= targetTimestamp) {
      return current;
    }

    while (current.getTime() < targetTimestamp) {
      switch (frequency) {
        case 'WEEKLY':
          current.setDate(current.getDate() + 7 * interval);
          break;
        case 'MONTHLY':
          current.setMonth(current.getMonth() + interval);
          break;
        case 'QUARTERLY':
          current.setMonth(current.getMonth() + 3 * interval);
          break;
        case 'YEARLY':
          current.setFullYear(current.getFullYear() + interval);
          break;
      }
    }

    return current;
  },

  /**
   * List recurring transactions for user
   */
  async listRecurring(
    userId: string,
    options: { status?: RecurrenceStatus; type?: 'INCOME' | 'EXPENSE' } = {}
  ): Promise<IRecurringTransaction[]> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const filter: Record<string, unknown> = { userId: uid };
    if (options.status) filter.status = options.status;
    if (options.type) filter.type = options.type;

    return (await RecurringTransaction.find(filter)
      .sort({ nextExpectedDate: 1 })
      .populate('accountId', 'name type currency')
      .populate('categoryId', 'name color icon')
      .populate('subcategoryId', 'name color icon')
      .lean()) as unknown as IRecurringTransaction[];
  },

  /**
   * Create recurring transaction
   */
  async createRecurring(
    userId: string,
    input: RecurringCreateInput
  ): Promise<IRecurringTransaction> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const account = await Account.findOne({
      _id: new mongoose.Types.ObjectId(input.accountId),
      userId: uid,
      isActive: true,
    });
    if (!account) throw Errors.notFound('Account');

    let categoryName: string | undefined = undefined;
    let subcategoryName: string | undefined = undefined;

    if (input.categoryId) {
      const cat = await Category.findOne({
        _id: new mongoose.Types.ObjectId(input.categoryId),
        userId: uid,
      });
      if (cat) categoryName = cat.name;
    }

    if (input.subcategoryId) {
      const sub = await Category.findOne({
        _id: new mongoose.Types.ObjectId(input.subcategoryId),
        userId: uid,
      });
      if (sub) subcategoryName = sub.name;
    }

    const startDate = new Date(input.startDate);
    const nextExpectedDate = input.nextExpectedDate
      ? new Date(input.nextExpectedDate)
      : RecurringService.calculateNextOccurrence(startDate, input.frequency, input.interval, new Date());

    const amountMinor = toMinorUnits(input.amount, account.currency as 'INR');

    const recurring = await RecurringTransaction.create({
      userId: uid,
      name: input.name,
      amount: amountMinor,
      currency: account.currency || 'INR',
      type: input.type,
      categoryId: input.categoryId ? new mongoose.Types.ObjectId(input.categoryId) : undefined,
      categoryName,
      subcategoryId: input.subcategoryId ? new mongoose.Types.ObjectId(input.subcategoryId) : undefined,
      subcategoryName,
      accountId: account._id,
      frequency: input.frequency,
      interval: input.interval || 1,
      startDate,
      nextExpectedDate,
      endDate: input.endDate ? new Date(input.endDate) : undefined,
      description: input.description || '',
      status: input.status || 'ACTIVE',
      notes: input.notes,
    });

    return recurring;
  },

  /**
   * Update recurring transaction
   */
  async updateRecurring(
    userId: string,
    recurringId: string,
    input: RecurringUpdateInput
  ): Promise<IRecurringTransaction> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const recurring = await RecurringTransaction.findOne({ _id: recurringId, userId: uid });
    if (!recurring) throw Errors.notFound('Recurring transaction');

    if (input.name) recurring.name = input.name;
    if (input.amount !== undefined) {
      recurring.amount = toMinorUnits(input.amount, recurring.currency as 'INR');
    }
    if (input.type) recurring.type = input.type;
    if (input.frequency) recurring.frequency = input.frequency;
    if (input.interval !== undefined) recurring.interval = input.interval;
    if (input.status) recurring.status = input.status;
    if (input.description !== undefined) recurring.description = input.description;
    if (input.notes !== undefined) recurring.notes = input.notes;
    if (input.endDate !== undefined) {
      recurring.endDate = input.endDate ? new Date(input.endDate) : undefined;
    }

    if (input.nextExpectedDate) {
      recurring.nextExpectedDate = new Date(input.nextExpectedDate);
    } else if (input.frequency || input.interval) {
      recurring.nextExpectedDate = RecurringService.calculateNextOccurrence(
        recurring.startDate,
        recurring.frequency,
        recurring.interval,
        new Date()
      );
    }

    await recurring.save();
    return recurring;
  },

  /**
   * Delete recurring transaction
   */
  async deleteRecurring(userId: string, recurringId: string): Promise<boolean> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const res = await RecurringTransaction.deleteOne({ _id: recurringId, userId: uid });
    if (res.deletedCount === 0) throw Errors.notFound('Recurring transaction');
    return true;
  },
};
