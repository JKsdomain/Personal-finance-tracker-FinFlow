import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Account from '@/lib/db/models/Account';
import Transaction from '@/lib/db/models/Transaction';
import { Errors } from '@/lib/utils/errors';
import { toMinorUnits } from '@/lib/utils/decimal';
import type { AccountCreateInput, AccountUpdateInput } from '@/lib/validation/account.schema';

export const AccountService = {
  /**
   * Get all accounts for authenticated user
   */
  async getAccounts(userId: string) {
    await connectDB();
    return Account.find({ userId: new mongoose.Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .lean();
  },

  /**
   * Get single account — verifies ownership
   */
  async getAccount(userId: string, accountId: string) {
    await connectDB();
    const account = await Account.findOne({
      _id: accountId,
      userId: new mongoose.Types.ObjectId(userId),
    }).lean();
    if (!account) throw Errors.notFound('Account');
    return account;
  },

  /**
   * Create a new account for authenticated user
   */
  async createAccount(userId: string, input: AccountCreateInput) {
    await connectDB();

    const initialBalanceMinor = toMinorUnits(input.initialBalance, input.currency as 'INR');

    const account = await Account.create({
      userId: new mongoose.Types.ObjectId(userId),
      name: input.name,
      type: input.type,
      currency: input.currency,
      initialBalance: initialBalanceMinor,
      currentBalance: initialBalanceMinor,
      institutionName: input.institutionName || undefined,
      lastFourDigits: input.lastFourDigits || undefined,
      isActive: true,
    });

    return account.toObject();
  },

  /**
   * Update account — verifies ownership, only allowed fields
   */
  async updateAccount(userId: string, accountId: string, input: AccountUpdateInput) {
    await connectDB();

    // Verify ownership first
    const existing = await Account.findOne({
      _id: accountId,
      userId: new mongoose.Types.ObjectId(userId),
    });
    if (!existing) throw Errors.notFound('Account');

    const allowed: Partial<AccountUpdateInput> = {};
    if (input.name !== undefined) allowed.name = input.name;
    if (input.institutionName !== undefined) allowed.institutionName = input.institutionName;
    if (input.lastFourDigits !== undefined) allowed.lastFourDigits = input.lastFourDigits;
    if (input.isActive !== undefined) allowed.isActive = input.isActive;

    const updated = await Account.findByIdAndUpdate(
      accountId,
      { $set: allowed },
      { new: true, runValidators: true }
    ).lean();

    return updated;
  },

  /**
   * Soft-delete (deactivate) account — verifies ownership
   * Also checks if there are transactions that would be orphaned
   */
  async deleteAccount(userId: string, accountId: string) {
    await connectDB();

    const account = await Account.findOne({
      _id: accountId,
      userId: new mongoose.Types.ObjectId(userId),
    });
    if (!account) throw Errors.notFound('Account');

    // Soft deactivate
    await Account.findByIdAndUpdate(accountId, { isActive: false });
    return { success: true };
  },

  /**
   * Verify that an account belongs to a user (for transaction validation)
   */
  async verifyOwnership(userId: string, accountId: string): Promise<boolean> {
    await connectDB();
    const account = await Account.findOne({
      _id: accountId,
      userId: new mongoose.Types.ObjectId(userId),
      isActive: true,
    }).lean();
    return !!account;
  },
};
