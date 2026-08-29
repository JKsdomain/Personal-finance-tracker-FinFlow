import mongoose, { Schema, Document, Model } from 'mongoose';

export type BudgetPeriod = 'MONTHLY' | 'WEEKLY' | 'QUARTERLY' | 'YEARLY';

export interface IBudget extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  categoryId: mongoose.Types.ObjectId;
  categoryName: string;
  amount: number; // Stored in minor units
  currency: string;
  period: BudgetPeriod;
  month: string; // 'YYYY-MM'
  year: number;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BudgetSchema = new Schema<IBudget>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required for budget'],
      index: true,
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Budget amount is required'],
      min: [1, 'Budget amount must be greater than 0'],
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    period: {
      type: String,
      enum: ['MONTHLY', 'WEEKLY', 'QUARTERLY', 'YEARLY'],
      default: 'MONTHLY',
      required: true,
    },
    month: {
      type: String,
      required: true,
      trim: true,
      match: [/^\d{4}-\d{2}$/, 'Month format must be YYYY-MM'],
      index: true,
    },
    year: {
      type: Number,
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Prevent multiple active budgets for the same user, category, period, and month
BudgetSchema.index(
  { userId: 1, categoryId: 1, period: 1, month: 1, isActive: 1 },
  { unique: true }
);

const Budget: Model<IBudget> =
  mongoose.models.Budget || mongoose.model<IBudget>('Budget', BudgetSchema);

export default Budget;
