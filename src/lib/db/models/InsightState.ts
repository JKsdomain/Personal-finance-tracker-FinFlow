import mongoose, { Schema, Document, Model } from 'mongoose';

export type InsightStatus = 'NEW' | 'VIEWED' | 'DISMISSED' | 'RESOLVED';

export interface IInsightState extends Document {
  userId: mongoose.Types.ObjectId;
  fingerprint: string;
  status: InsightStatus;
  viewedAt?: Date;
  dismissedAt?: Date;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InsightStateSchema = new Schema<IInsightState>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fingerprint: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['NEW', 'VIEWED', 'DISMISSED', 'RESOLVED'],
      default: 'NEW',
      required: true,
    },
    viewedAt: { type: Date },
    dismissedAt: { type: Date },
    resolvedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

// Compound index to guarantee uniqueness of user lifecycle tracking per fingerprint
InsightStateSchema.index({ userId: 1, fingerprint: 1 }, { unique: true });

const InsightState: Model<IInsightState> =
  mongoose.models.InsightState || mongoose.model<IInsightState>('InsightState', InsightStateSchema);

export default InsightState;
