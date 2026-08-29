import mongoose, { Schema, Document, Model } from 'mongoose';

export type CategoryType = 'INCOME' | 'EXPENSE';
export type CategoryClassification = 'ESSENTIAL' | 'DISCRETIONARY' | 'OTHER';

export interface ICategoryBase {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  type: CategoryType;
  classification: CategoryClassification;
  color: string;
  icon: string;
  parentId?: mongoose.Types.ObjectId;
  isDefault: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICategory extends ICategoryBase, Document {}

const CategorySchema = new Schema<ICategory>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [60, 'Category name cannot exceed 60 characters'],
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    type: {
      type: String,
      enum: ['INCOME', 'EXPENSE'],
      required: [true, 'Category type is required'],
    },
    classification: {
      type: String,
      enum: ['ESSENTIAL', 'DISCRETIONARY', 'OTHER'],
      default: 'ESSENTIAL',
      required: true,
    },
    color: {
      type: String,
      default: '#2563EB',
      trim: true,
    },
    icon: {
      type: String,
      default: 'Tag',
      trim: true,
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
      index: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Compound index for querying user categories by type and status
CategorySchema.index({ userId: 1, type: 1, isActive: 1 });
CategorySchema.index({ userId: 1, parentId: 1 });
CategorySchema.index({ userId: 1, slug: 1, parentId: 1 }, { unique: true });

const Category: Model<ICategory> =
  mongoose.models.Category || mongoose.model<ICategory>('Category', CategorySchema);

export default Category;
