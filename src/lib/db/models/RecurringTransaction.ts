import mongoose, { Schema, Document, Model } from 'mongoose';

export type RecurrenceFrequency = 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY';
export type RecurrenceStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED';

export interface IRecurringTransaction extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  amount: number; // Stored in minor units
  currency: string;
  type: 'INCOME' | 'EXPENSE';
  categoryId?: mongoose.Types.ObjectId;
  categoryName?: string;
  subcategoryId?: mongoose.Types.ObjectId;
  subcategoryName?: string;
  accountId: mongoose.Types.ObjectId;
  frequency: RecurrenceFrequency;
  interval: number; // e.g. 1 for every 1 month, 2 for every 2 weeks
  startDate: Date;
  nextExpectedDate: Date;
  endDate?: Date;
  description: string;
  status: RecurrenceStatus;
  isAutoDetected: boolean;
  detectionConfidence?: number;
  lastDetectedDate?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RecurringTransactionSchema = new Schema<IRecurringTransaction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Recurring transaction name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [1, 'Amount must be greater than 0'],
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    type: {
      type: String,
      enum: ['INCOME', 'EXPENSE'],
      required: [true, 'Type is required'],
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
    },
    categoryName: {
      type: String,
      trim: true,
    },
    subcategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
    },
    subcategoryName: {
      type: String,
      trim: true,
    },
    accountId: {
      type: Schema.Types.ObjectId,
      ref: 'Account',
      required: [true, 'Account is required'],
    },
    frequency: {
      type: String,
      enum: ['WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY'],
      default: 'MONTHLY',
      required: true,
    },
    interval: {
      type: Number,
      default: 1,
      min: [1, 'Interval must be at least 1'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    nextExpectedDate: {
      type: Date,
      required: [true, 'Next expected date is required'],
      index: true,
    },
    endDate: {
      type: Date,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'PAUSED', 'CANCELLED'],
      default: 'ACTIVE',
      index: true,
    },
    isAutoDetected: {
      type: Boolean,
      default: false,
    },
    detectionConfidence: {
      type: Number,
      min: 0,
      max: 100,
    },
    lastDetectedDate: {
      type: Date,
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

RecurringTransactionSchema.index({ userId: 1, status: 1, nextExpectedDate: 1 });

const RecurringTransaction: Model<IRecurringTransaction> =
  mongoose.models.RecurringTransaction ||
  mongoose.model<IRecurringTransaction>('RecurringTransaction', RecurringTransactionSchema);

export default RecurringTransaction;
