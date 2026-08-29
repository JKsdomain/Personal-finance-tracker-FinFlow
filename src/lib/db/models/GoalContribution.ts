import mongoose, { Schema, Document, Model } from 'mongoose';

export type ContributionSource = 'MANUAL' | 'SAVINGS' | 'AUTOMATIC' | 'OTHER';

export interface IGoalContributionBase {
  _id: mongoose.Types.ObjectId;
  goalId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  amount: number; // in integer minor units (paise)
  currency: string;
  date: Date;
  source: ContributionSource;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IGoalContribution extends IGoalContributionBase, Document {}

const GoalContributionSchema = new Schema<IGoalContribution>(
  {
    goalId: {
      type: Schema.Types.ObjectId,
      ref: 'Goal',
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: [true, 'Contribution amount is required'],
      min: [1, 'Contribution amount must be greater than 0'],
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Contribution date is required'],
      default: Date.now,
    },
    source: {
      type: String,
      enum: ['MANUAL', 'SAVINGS', 'AUTOMATIC', 'OTHER'],
      default: 'MANUAL',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
  }
);

GoalContributionSchema.index({ goalId: 1, date: -1 });
GoalContributionSchema.index({ userId: 1, date: -1 });

const GoalContribution: Model<IGoalContribution> =
  mongoose.models.GoalContribution ||
  mongoose.model<IGoalContribution>('GoalContribution', GoalContributionSchema);

export default GoalContribution;
