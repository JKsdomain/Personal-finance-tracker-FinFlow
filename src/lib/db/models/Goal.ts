import mongoose, { Schema, Document, Model } from 'mongoose';

export type GoalCategory =
  | 'EMERGENCY_FUND'
  | 'SAVINGS'
  | 'PURCHASE'
  | 'TRAVEL'
  | 'EDUCATION'
  | 'INVESTMENT'
  | 'DEBT_PAYOFF'
  | 'OTHER';

export type GoalPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type GoalStatus = 'ACTIVE' | 'COMPLETED' | 'PAUSED' | 'CANCELLED';

export interface IGoalBase {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  targetAmount: number; // in integer minor units (paise)
  currentAmount: number; // in integer minor units (paise)
  currency: string;
  targetDate: Date;
  category: GoalCategory;
  priority: GoalPriority;
  status: GoalStatus;
  color: string;
  icon: string;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IGoal extends IGoalBase, Document {}

const GoalSchema = new Schema<IGoal>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Goal name is required'],
      trim: true,
      maxlength: [100, 'Goal name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    targetAmount: {
      type: Number,
      required: [true, 'Target amount is required'],
      min: [1, 'Target amount must be greater than 0'],
    },
    currentAmount: {
      type: Number,
      default: 0,
      min: [0, 'Current amount cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    targetDate: {
      type: Date,
      required: [true, 'Target date is required'],
    },
    category: {
      type: String,
      enum: [
        'EMERGENCY_FUND',
        'SAVINGS',
        'PURCHASE',
        'TRAVEL',
        'EDUCATION',
        'INVESTMENT',
        'DEBT_PAYOFF',
        'OTHER',
      ],
      default: 'SAVINGS',
    },
    priority: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
      default: 'MEDIUM',
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'COMPLETED', 'PAUSED', 'CANCELLED'],
      default: 'ACTIVE',
      index: true,
    },
    color: {
      type: String,
      default: '#2563EB',
    },
    icon: {
      type: String,
      default: 'Target',
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

GoalSchema.index({ userId: 1, status: 1 });
GoalSchema.index({ userId: 1, targetDate: 1 });

const Goal: Model<IGoal> =
  mongoose.models.Goal || mongoose.model<IGoal>('Goal', GoalSchema);

export default Goal;
