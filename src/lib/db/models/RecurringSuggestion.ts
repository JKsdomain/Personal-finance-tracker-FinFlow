import mongoose, { Schema, Document, Model } from 'mongoose';
import type { RecurrenceFrequency } from './RecurringTransaction';

export type SuggestionStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'IGNORED';

export interface IRecurringSuggestion extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  merchantGroup: string;
  sampleDescription: string;
  estimatedAmount: number; // Stored in minor units
  currency: string;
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
  status: SuggestionStatus;
  explanation: string[];
  createdAt: Date;
  updatedAt: Date;
}

const RecurringSuggestionSchema = new Schema<IRecurringSuggestion>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    merchantGroup: {
      type: String,
      required: true,
      trim: true,
    },
    sampleDescription: {
      type: String,
      required: true,
      trim: true,
    },
    estimatedAmount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    type: {
      type: String,
      enum: ['INCOME', 'EXPENSE'],
      required: true,
    },
    suggestedCategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
    },
    suggestedCategoryName: {
      type: String,
      trim: true,
    },
    suggestedAccountId: {
      type: Schema.Types.ObjectId,
      ref: 'Account',
    },
    suggestedAccountName: {
      type: String,
      trim: true,
    },
    frequency: {
      type: String,
      enum: ['WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY'],
      required: true,
    },
    estimatedIntervalDays: {
      type: Number,
      required: true,
    },
    confidenceScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    occurrences: {
      type: Number,
      required: true,
      min: 2,
    },
    firstDate: {
      type: Date,
      required: true,
    },
    lastDate: {
      type: Date,
      required: true,
    },
    nextExpectedDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'REJECTED', 'IGNORED'],
      default: 'PENDING',
      index: true,
    },
    explanation: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

RecurringSuggestionSchema.index({ userId: 1, merchantGroup: 1, frequency: 1 }, { unique: true });
RecurringSuggestionSchema.index({ userId: 1, status: 1 });

const RecurringSuggestion: Model<IRecurringSuggestion> =
  mongoose.models.RecurringSuggestion ||
  mongoose.model<IRecurringSuggestion>('RecurringSuggestion', RecurringSuggestionSchema);

export default RecurringSuggestion;
