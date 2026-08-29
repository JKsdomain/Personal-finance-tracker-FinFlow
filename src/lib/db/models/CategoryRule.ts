import mongoose, { Schema, Document, Model } from 'mongoose';

export type RuleField = 'DESCRIPTION' | 'NOTES' | 'PAYMENT_METHOD';
export type RuleCondition = 'CONTAINS' | 'EQUALS' | 'STARTS_WITH' | 'ENDS_WITH' | 'REGEX';

export interface ICategoryRule extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  priority: number;
  field: RuleField;
  condition: RuleCondition;
  matchValue: string;
  targetCategoryId: mongoose.Types.ObjectId;
  targetCategoryName?: string;
  targetSubcategoryId?: mongoose.Types.ObjectId;
  targetSubcategoryName?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CategoryRuleSchema = new Schema<ICategoryRule>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Rule name is required'],
      trim: true,
      maxlength: [100, 'Rule name cannot exceed 100 characters'],
    },
    priority: {
      type: Number,
      default: 10,
      index: true,
    },
    field: {
      type: String,
      enum: ['DESCRIPTION', 'NOTES', 'PAYMENT_METHOD'],
      default: 'DESCRIPTION',
      required: true,
    },
    condition: {
      type: String,
      enum: ['CONTAINS', 'EQUALS', 'STARTS_WITH', 'ENDS_WITH', 'REGEX'],
      default: 'CONTAINS',
      required: true,
    },
    matchValue: {
      type: String,
      required: [true, 'Match value is required'],
      trim: true,
      maxlength: [200, 'Match value cannot exceed 200 characters'],
    },
    targetCategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Target category is required'],
    },
    targetCategoryName: {
      type: String,
      trim: true,
    },
    targetSubcategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    targetSubcategoryName: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

CategoryRuleSchema.index({ userId: 1, isActive: 1, priority: -1 });

const CategoryRule: Model<ICategoryRule> =
  mongoose.models.CategoryRule || mongoose.model<ICategoryRule>('CategoryRule', CategoryRuleSchema);

export default CategoryRule;
