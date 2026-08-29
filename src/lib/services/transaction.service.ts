import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Transaction from '@/lib/db/models/Transaction';
import Account from '@/lib/db/models/Account';
import { Errors } from '@/lib/utils/errors';
import { toMinorUnits, addMinorUnits, subtractMinorUnits } from '@/lib/utils/decimal';
import { isValidCategory, isValidSubcategory } from '@/lib/utils/categories';
import { CategorizationEngine } from './categories/categorization.engine';
import type {
  TransactionCreateInput,
  TransactionUpdateInput,
  TransactionQueryInput,
} from '@/lib/validation/transaction.schema';

export const TransactionService = {
  /**
   * List transactions for user with filtering, search, and pagination
   */
  async listTransactions(userId: string, query: TransactionQueryInput) {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const filter: Record<string, unknown> = {
      userId: uid,
      isDeleted: false,
    };

    if (query.type) filter.type = query.type;
    if (query.category) filter.category = query.category;
    if (query.accountId) {
      // Verify account belongs to user
      const account = await Account.findOne({ _id: query.accountId, userId: uid }).lean();
      if (!account) throw Errors.notFound('Account');
      filter.accountId = new mongoose.Types.ObjectId(query.accountId);
    }

    if (query.search) {
      filter.description = { $regex: query.search.trim(), $options: 'i' };
    }

    const dateFilter: Record<string, Date> = {};
    if (query.dateFrom) dateFilter.$gte = new Date(query.dateFrom);
    if (query.dateTo) dateFilter.$lte = new Date(query.dateTo);
    if (Object.keys(dateFilter).length) filter.date = dateFilter;

    const sortField = query.sortBy || 'date';
    const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

    const total = await Transaction.countDocuments(filter);
    const pageSize = Math.min(query.pageSize || 20, 100);
    const page = query.page || 1;
    const skip = (page - 1) * pageSize;

    const transactions = await Transaction.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(pageSize)
      .populate('accountId', 'name type currency')
      .populate('destinationAccountId', 'name type currency')
      .lean();

    return {
      transactions,
      pagination: {
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
        hasNext: page < Math.ceil(total / pageSize),
        hasPrev: page > 1,
      },
    };
  },

  /**
   * Get single transaction — verifies ownership
   */
  async getTransaction(userId: string, transactionId: string) {
    await connectDB();
    const tx = await Transaction.findOne({
      _id: transactionId,
      userId: new mongoose.Types.ObjectId(userId),
      isDeleted: false,
    })
      .populate('accountId', 'name type currency')
      .populate('destinationAccountId', 'name type currency')
      .lean();
    if (!tx) throw Errors.notFound('Transaction');
    return tx;
  },

  /**
   * Create transaction — atomically updates account balance(s)
   */
  async createTransaction(userId: string, input: TransactionCreateInput) {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    // Business validation: verify account ownership
    const sourceAccount = await Account.findOne({
      _id: input.accountId,
      userId: uid,
      isActive: true,
    });
    if (!sourceAccount) throw Errors.notFound('Account');

    // Auto-categorization via rule engine if category is not explicitly passed
    let assignedCategory = input.category;
    let assignedSubcategory = input.subcategory;

    if (input.type !== 'TRANSFER' && !assignedCategory) {
      const matched = await CategorizationEngine.evaluate(userId, {
        description: input.description,
        notes: input.notes,
        paymentMethod: input.paymentMethod,
      });
      if (matched) {
        assignedCategory = matched.category;
        if (!assignedSubcategory && matched.subcategory) {
          assignedSubcategory = matched.subcategory;
        }
      }
    }

    const amountMinor = toMinorUnits(input.amount, sourceAccount.currency as 'INR');

    const mongoSession = await mongoose.startSession();
    mongoSession.startTransaction();

    try {
      // Create the transaction
      const [tx] = await Transaction.create(
        [
          {
            userId: uid,
            accountId: new mongoose.Types.ObjectId(input.accountId),
            destinationAccountId: input.destinationAccountId
              ? new mongoose.Types.ObjectId(input.destinationAccountId)
              : undefined,
            type: input.type,
            amount: amountMinor,
            date: new Date(input.date),
            category: input.type === 'TRANSFER' ? 'Transfer' : assignedCategory || (input.type === 'INCOME' ? 'Other Income' : 'Other Expense'),
            subcategory: assignedSubcategory,
            paymentMethod: input.paymentMethod,
            description: input.description,
            tags: input.tags || [],
            notes: input.notes,
          },
        ],
        { session: mongoSession }
      );

      // Update account balance(s)
      if (input.type === 'INCOME') {
        await Account.findByIdAndUpdate(
          input.accountId,
          { $inc: { currentBalance: amountMinor } },
          { session: mongoSession }
        );
      } else if (input.type === 'EXPENSE') {
        await Account.findByIdAndUpdate(
          input.accountId,
          { $inc: { currentBalance: -amountMinor } },
          { session: mongoSession }
        );
      } else if (input.type === 'TRANSFER' && input.destinationAccountId) {
        // Verify destination account ownership
        const destAccount = await Account.findOne({
          _id: input.destinationAccountId,
          userId: uid,
          isActive: true,
        }).session(mongoSession);
        if (!destAccount) {
          await mongoSession.abortTransaction();
          throw Errors.notFound('Destination account');
        }
        if (input.accountId === input.destinationAccountId) {
          await mongoSession.abortTransaction();
          throw Errors.sameAccountTransfer();
        }
        // Debit source
        await Account.findByIdAndUpdate(
          input.accountId,
          { $inc: { currentBalance: -amountMinor } },
          { session: mongoSession }
        );
        // Credit destination
        await Account.findByIdAndUpdate(
          input.destinationAccountId,
          { $inc: { currentBalance: amountMinor } },
          { session: mongoSession }
        );
      }

      await mongoSession.commitTransaction();
      return tx.toObject();
    } catch (err) {
      await mongoSession.abortTransaction();
      throw err;
    } finally {
      await mongoSession.endSession();
    }
  },

  /**
   * Update transaction metadata — no balance recalculation for amount changes in this version
   * (editing amount reverses old and applies new)
   */
  async updateTransaction(userId: string, txId: string, input: TransactionUpdateInput) {
    await connectDB();

    const tx = await Transaction.findOne({
      _id: txId,
      userId: new mongoose.Types.ObjectId(userId),
      isDeleted: false,
    });
    if (!tx) throw Errors.notFound('Transaction');

    // If amount is changing, revert old balance effect and apply new
    if (input.amount !== undefined) {
      const account = await Account.findOne({
        _id: tx.accountId,
        userId: new mongoose.Types.ObjectId(userId),
      });
      if (!account) throw Errors.notFound('Account');

      const newAmountMinor = toMinorUnits(input.amount, account.currency as 'INR');
      const diff = newAmountMinor - tx.amount;

      const mongoSession = await mongoose.startSession();
      mongoSession.startTransaction();
      try {
        if (tx.type === 'INCOME') {
          await Account.findByIdAndUpdate(tx.accountId, { $inc: { currentBalance: diff } }, { session: mongoSession });
        } else if (tx.type === 'EXPENSE') {
          await Account.findByIdAndUpdate(tx.accountId, { $inc: { currentBalance: -diff } }, { session: mongoSession });
        } else if (tx.type === 'TRANSFER' && tx.destinationAccountId) {
          await Account.findByIdAndUpdate(tx.accountId, { $inc: { currentBalance: -diff } }, { session: mongoSession });
          await Account.findByIdAndUpdate(tx.destinationAccountId, { $inc: { currentBalance: diff } }, { session: mongoSession });
        }

        const updated = await Transaction.findByIdAndUpdate(
          txId,
          { $set: { ...input, amount: newAmountMinor, date: input.date ? new Date(input.date) : tx.date } },
          { new: true, session: mongoSession }
        ).lean();

        await mongoSession.commitTransaction();
        return updated;
      } catch (err) {
        await mongoSession.abortTransaction();
        throw err;
      } finally {
        await mongoSession.endSession();
      }
    }

    // Non-amount update
    const updateData: Record<string, unknown> = {};
    if (input.date) updateData.date = new Date(input.date);
    if (input.category) updateData.category = input.category;
    if (input.subcategory !== undefined) updateData.subcategory = input.subcategory;
    if (input.paymentMethod) updateData.paymentMethod = input.paymentMethod;
    if (input.description) updateData.description = input.description;
    if (input.tags) updateData.tags = input.tags;
    if (input.notes !== undefined) updateData.notes = input.notes;

    return Transaction.findByIdAndUpdate(txId, { $set: updateData }, { new: true }).lean();
  },

  /**
   * Soft-delete transaction — reverses balance effect atomically
   */
  async deleteTransaction(userId: string, txId: string) {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const tx = await Transaction.findOne({ _id: txId, userId: uid, isDeleted: false });
    if (!tx) throw Errors.notFound('Transaction');

    const mongoSession = await mongoose.startSession();
    mongoSession.startTransaction();
    try {
      // Reverse balance effect
      if (tx.type === 'INCOME') {
        await Account.findByIdAndUpdate(tx.accountId, { $inc: { currentBalance: -tx.amount } }, { session: mongoSession });
      } else if (tx.type === 'EXPENSE') {
        await Account.findByIdAndUpdate(tx.accountId, { $inc: { currentBalance: tx.amount } }, { session: mongoSession });
      } else if (tx.type === 'TRANSFER' && tx.destinationAccountId) {
        await Account.findByIdAndUpdate(tx.accountId, { $inc: { currentBalance: tx.amount } }, { session: mongoSession });
        await Account.findByIdAndUpdate(tx.destinationAccountId, { $inc: { currentBalance: -tx.amount } }, { session: mongoSession });
      }

      // Soft delete
      await Transaction.findByIdAndUpdate(txId, { isDeleted: true }, { session: mongoSession });

      await mongoSession.commitTransaction();
      return { success: true };
    } catch (err) {
      await mongoSession.abortTransaction();
      throw err;
    } finally {
      await mongoSession.endSession();
    }
  },
};
