import mongoose, { Schema, Document, Model } from 'mongoose';
import { ACCOUNT_TYPES, SUPPORTED_CURRENCIES } from '@/lib/utils/categories';

export interface IAccount extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  type: string;
  currency: string;
  initialBalance: number; // stored in minor units (paise/cents)
  currentBalance: number; // stored in minor units
  institutionName?: string;
  lastFourDigits?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AccountSchema = new Schema<IAccount>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Account name is required'],
      trim: true,
      minlength: [1, 'Account name is required'],
      maxlength: [100, 'Account name must be at most 100 characters'],
    },
    type: {
      type: String,
      enum: ACCOUNT_TYPES,
      required: [true, 'Account type is required'],
    },
    currency: {
      type: String,
      enum: SUPPORTED_CURRENCIES,
      default: 'INR',
    },
    initialBalance: {
      type: Number,
      default: 0,
      min: [0, 'Initial balance cannot be negative'],
    },
    currentBalance: {
      type: Number,
      default: 0,
    },
    institutionName: {
      type: String,
      trim: true,
      maxlength: [100, 'Institution name must be at most 100 characters'],
    },
    lastFourDigits: {
      type: String,
      match: [/^\d{4}$/, 'Last four digits must be exactly 4 numeric digits'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Compound indexes for common queries
AccountSchema.index({ userId: 1, isActive: 1 });
AccountSchema.index({ userId: 1, type: 1 });
AccountSchema.index({ userId: 1, createdAt: -1 });

const Account: Model<IAccount> =
  mongoose.models.Account || mongoose.model<IAccount>('Account', AccountSchema);

export default Account;
