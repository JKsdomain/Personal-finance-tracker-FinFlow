import mongoose, { Schema, Document, Model } from 'mongoose';
import { SUPPORTED_CURRENCIES, DATE_FORMATS, WEEK_STARTS, DASHBOARD_PERIODS, TIMEZONES } from '@/lib/utils/categories';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  password?: string; // bcrypt hash — NEVER returned in API responses
  currency: string;
  timezone: string;
  dateFormat: string;
  weekStart: string;
  dashPeriod: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must be at most 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email'],
      maxlength: [254, 'Email must be at most 254 characters'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false, // Never returned in queries by default
    },
    currency: {
      type: String,
      enum: SUPPORTED_CURRENCIES,
      default: 'INR',
    },
    timezone: {
      type: String,
      enum: TIMEZONES,
      default: 'Asia/Kolkata',
    },
    dateFormat: {
      type: String,
      enum: DATE_FORMATS,
      default: 'DD/MM/YYYY',
    },
    weekStart: {
      type: String,
      enum: WEEK_STARTS,
      default: 'monday',
    },
    dashPeriod: {
      type: String,
      enum: DASHBOARD_PERIODS,
      default: '30d',
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Indexes
UserSchema.index({ email: 1 }, { unique: true });

// Prevent returning password in toJSON
UserSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  },
});

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

export default User;
