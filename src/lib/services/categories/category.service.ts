import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Category, {
  ICategory,
  ICategoryBase,
  CategoryType,
  CategoryClassification,
} from '@/lib/db/models/Category';
import Transaction from '@/lib/db/models/Transaction';
import { Errors } from '@/lib/utils/errors';
import { fromMinorUnits } from '@/lib/utils/decimal';
import { Statistics } from '@/lib/utils/statistics';
import type { CategoryCreateInput, CategoryUpdateInput } from '@/lib/validation/category.schema';

export type CategoryWithSubcategories = ICategoryBase & {
  subcategories: ICategoryBase[];
};

export interface CategoryAnalyticsResult {
  totalExpense: number;
  totalIncome: number;
  essentialSpending: number;
  discretionarySpending: number;
  otherSpending: number;
  essentialRatio: number; // percentage 0-100
  discretionaryRatio: number; // percentage 0-100
  categoryBreakdown: {
    id: string;
    name: string;
    type: CategoryType;
    classification: CategoryClassification;
    color: string;
    icon: string;
    amount: number;
    percentage: number;
    transactionCount: number;
    subcategories: {
      id?: string;
      name: string;
      amount: number;
      percentage: number;
      transactionCount: number;
    }[];
  }[];
  topCategories: {
    name: string;
    amount: number;
    percentage: number;
    color: string;
    icon: string;
    classification: CategoryClassification;
  }[];
}

const DEFAULT_SEEDS: Array<{
  name: string;
  type: CategoryType;
  classification: CategoryClassification;
  color: string;
  icon: string;
  subcategories: string[];
}> = [
  // Income
  {
    name: 'Salary',
    type: 'INCOME',
    classification: 'ESSENTIAL',
    color: '#10B981',
    icon: 'Briefcase',
    subcategories: ['Base Salary', 'Bonus', 'Commission', 'Overtime'],
  },
  {
    name: 'Freelance',
    type: 'INCOME',
    classification: 'DISCRETIONARY',
    color: '#06B6D4',
    icon: 'Laptop',
    subcategories: ['Consulting', 'Projects', 'Gigs'],
  },
  {
    name: 'Investment',
    type: 'INCOME',
    classification: 'DISCRETIONARY',
    color: '#8B5CF6',
    icon: 'TrendingUp',
    subcategories: ['Dividends', 'Capital Gains', 'Interest', 'Rental Income'],
  },
  {
    name: 'Business',
    type: 'INCOME',
    classification: 'ESSENTIAL',
    color: '#F59E0B',
    icon: 'Building',
    subcategories: ['Revenue', 'Refund', 'Reimbursement'],
  },
  {
    name: 'Other Income',
    type: 'INCOME',
    classification: 'OTHER',
    color: '#64748B',
    icon: 'Gift',
    subcategories: ['Gift', 'Inheritance', 'Lottery', 'Other Income'],
  },
  // Expenses
  {
    name: 'Food',
    type: 'EXPENSE',
    classification: 'ESSENTIAL',
    color: '#EF4444',
    icon: 'Utensils',
    subcategories: ['Groceries', 'Restaurants', 'Delivery', 'Snacks', 'Coffee'],
  },
  {
    name: 'Transport',
    type: 'EXPENSE',
    classification: 'ESSENTIAL',
    color: '#F97316',
    icon: 'Car',
    subcategories: ['Fuel', 'Public Transport', 'Taxi/Cab', 'Parking', 'Vehicle Maintenance'],
  },
  {
    name: 'Housing',
    type: 'EXPENSE',
    classification: 'ESSENTIAL',
    color: '#8B5CF6',
    icon: 'Home',
    subcategories: ['Rent', 'Mortgage', 'Utilities', 'Maintenance', 'Furniture'],
  },
  {
    name: 'Utilities',
    type: 'EXPENSE',
    classification: 'ESSENTIAL',
    color: '#06B6D4',
    icon: 'Zap',
    subcategories: ['Electricity', 'Water', 'Internet', 'Phone', 'Gas'],
  },
  {
    name: 'Healthcare',
    type: 'EXPENSE',
    classification: 'ESSENTIAL',
    color: '#10B981',
    icon: 'HeartPulse',
    subcategories: ['Doctor', 'Medicine', 'Hospital', 'Insurance', 'Gym'],
  },
  {
    name: 'Education',
    type: 'EXPENSE',
    classification: 'ESSENTIAL',
    color: '#3B82F6',
    icon: 'GraduationCap',
    subcategories: ['Tuition', 'Books', 'Courses', 'Stationery'],
  },
  {
    name: 'Shopping',
    type: 'EXPENSE',
    classification: 'DISCRETIONARY',
    color: '#EC4899',
    icon: 'ShoppingBag',
    subcategories: ['Clothing', 'Electronics', 'Accessories', 'Home Goods'],
  },
  {
    name: 'Entertainment',
    type: 'EXPENSE',
    classification: 'DISCRETIONARY',
    color: '#F43F5E',
    icon: 'Tv',
    subcategories: ['Movies', 'Games', 'Streaming', 'Events', 'Hobbies'],
  },
  {
    name: 'Personal',
    type: 'EXPENSE',
    classification: 'DISCRETIONARY',
    color: '#A855F7',
    icon: 'User',
    subcategories: ['Haircut', 'Beauty', 'Laundry', 'Personal Care'],
  },
  {
    name: 'Finance',
    type: 'EXPENSE',
    classification: 'ESSENTIAL',
    color: '#64748B',
    icon: 'CreditCard',
    subcategories: ['Loan EMI', 'Credit Card Bill', 'Insurance Premium', 'Bank Fees'],
  },
  {
    name: 'Travel',
    type: 'EXPENSE',
    classification: 'DISCRETIONARY',
    color: '#14B8A6',
    icon: 'Plane',
    subcategories: ['Flights', 'Hotels', 'Tours', 'Visa'],
  },
  {
    name: 'Other Expense',
    type: 'EXPENSE',
    classification: 'OTHER',
    color: '#94A3B8',
    icon: 'Tag',
    subcategories: ['Miscellaneous', 'Gifts', 'Charity', 'Fines'],
  },
];

export const CategoryService = {
  /**
   * Automatically ensure default categories are provisioned for user if empty
   */
  async ensureDefaultCategories(userId: string): Promise<void> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const count = await Category.countDocuments({ userId: uid });
    if (count > 0) return;

    for (let i = 0; i < DEFAULT_SEEDS.length; i++) {
      const seed = DEFAULT_SEEDS[i];
      const parent = (await Category.create({
        userId: uid,
        name: seed.name,
        slug: seed.name.toLowerCase().replace(/\s+/g, '-'),
        type: seed.type,
        classification: seed.classification,
        color: seed.color,
        icon: seed.icon,
        isDefault: true,
        isActive: true,
        sortOrder: i,
      })) as unknown as ICategory;

      for (let j = 0; j < seed.subcategories.length; j++) {
        const subName = seed.subcategories[j];
        await Category.create({
          userId: uid,
          name: subName,
          slug: `${parent.slug}-${subName.toLowerCase().replace(/\s+/g, '-')}`,
          type: seed.type,
          classification: seed.classification,
          color: seed.color,
          icon: seed.icon,
          parentId: parent._id,
          isDefault: true,
          isActive: true,
          sortOrder: j,
        });
      }
    }
  },

  /**
   * List hierarchical category tree for user
   */
  async listCategories(
    userId: string,
    options: { type?: CategoryType; includeInactive?: boolean } = {}
  ): Promise<CategoryWithSubcategories[]> {
    await connectDB();
    await CategoryService.ensureDefaultCategories(userId);

    const uid = new mongoose.Types.ObjectId(userId);
    const filter: Record<string, unknown> = { userId: uid };
    if (options.type) filter.type = options.type;
    if (!options.includeInactive) filter.isActive = true;

    const allCategories = (await Category.find(filter)
      .sort({ sortOrder: 1, name: 1 })
      .lean()) as unknown as ICategoryBase[];

    const parentCategories: CategoryWithSubcategories[] = [];
    const subcategoryMap = new Map<string, ICategoryBase[]>();

    for (const cat of allCategories) {
      if (cat.parentId) {
        const pid = cat.parentId.toString();
        if (!subcategoryMap.has(pid)) subcategoryMap.set(pid, []);
        subcategoryMap.get(pid)!.push(cat);
      }
    }

    for (const cat of allCategories) {
      if (!cat.parentId) {
        const subs = subcategoryMap.get(cat._id.toString()) || [];
        parentCategories.push({
          ...cat,
          subcategories: subs,
        });
      }
    }

    return parentCategories;
  },

  /**
   * Create custom category or subcategory
   */
  async createCategory(userId: string, input: CategoryCreateInput): Promise<ICategory> {
    await connectDB();
    await CategoryService.ensureDefaultCategories(userId);
    const uid = new mongoose.Types.ObjectId(userId);

    let parentCategory: ICategory | null = null;
    let parentIdObj: mongoose.Types.ObjectId | null = null;

    if (input.parentId) {
      parentIdObj = new mongoose.Types.ObjectId(input.parentId);
      parentCategory = await Category.findOne({ _id: parentIdObj, userId: uid });
      if (!parentCategory) {
        throw Errors.notFound('Parent category');
      }
      if (parentCategory.parentId) {
        throw Errors.validation('Subcategories cannot be nested more than one level');
      }
    }

    const slug = parentCategory
      ? `${parentCategory.slug}-${input.name.toLowerCase().replace(/\s+/g, '-')}`
      : input.name.toLowerCase().replace(/\s+/g, '-');

    const existing = await Category.findOne({
      userId: uid,
      slug,
      parentId: parentIdObj,
      isActive: true,
    });
    if (existing) {
      throw Errors.conflict('A category with this name already exists in this scope');
    }

    const category = await Category.create({
      userId: uid,
      name: input.name,
      slug,
      type: input.type,
      classification: input.classification || parentCategory?.classification || 'ESSENTIAL',
      color: input.color || parentCategory?.color || '#2563EB',
      icon: input.icon || parentCategory?.icon || 'Tag',
      parentId: parentIdObj || undefined,
      isDefault: false,
      isActive: true,
    });

    return category;
  },

  /**
   * Update category
   */
  async updateCategory(
    userId: string,
    categoryId: string,
    input: CategoryUpdateInput
  ): Promise<ICategory> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const category = await Category.findOne({ _id: categoryId, userId: uid });
    if (!category) throw Errors.notFound('Category');

    if (input.name && input.name !== category.name) {
      category.name = input.name;
      category.slug = category.parentId
        ? `${category.slug.split('-')[0]}-${input.name.toLowerCase().replace(/\s+/g, '-')}`
        : input.name.toLowerCase().replace(/\s+/g, '-');
    }

    if (input.type) category.type = input.type;
    if (input.classification) category.classification = input.classification;
    if (input.color) category.color = input.color;
    if (input.icon) category.icon = input.icon;
    if (input.isActive !== undefined) category.isActive = input.isActive;

    await category.save();
    return category;
  },

  /**
   * Delete or archive category safely
   */
  async deleteCategory(userId: string, categoryId: string): Promise<{ success: boolean; action: 'DELETED' | 'ARCHIVED' }> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    const category = await Category.findOne({ _id: categoryId, userId: uid });
    if (!category) throw Errors.notFound('Category');

    // Check if category has transactions
    const txCount = await Transaction.countDocuments({
      userId: uid,
      $or: [{ category: category.name }, { subcategory: category.name }],
      isDeleted: false,
    });

    if (txCount > 0) {
      // Soft archive to preserve historical transaction integrity
      category.isActive = false;
      await category.save();
      // Also archive subcategories if it's a parent
      await Category.updateMany({ userId: uid, parentId: category._id }, { isActive: false });
      return { success: true, action: 'ARCHIVED' };
    }

    // Hard delete if clean
    await Category.deleteMany({ userId: uid, parentId: category._id });
    await Category.deleteOne({ _id: category._id });
    return { success: true, action: 'DELETED' };
  },

  /**
   * Category analytics: essential vs discretionary, breakdown, trends
   */
  async getCategoryAnalytics(
    userId: string,
    options: { startDate?: string; endDate?: string } = {}
  ): Promise<CategoryAnalyticsResult> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);
    await CategoryService.ensureDefaultCategories(userId);

    const categories = (await Category.find({ userId: uid, isActive: true }).lean()) as unknown as ICategory[];
    const categoryMap = new Map<string, ICategory>();
    for (const c of categories) {
      categoryMap.set(c.name.toLowerCase(), c);
    }

    const filter: Record<string, unknown> = {
      userId: uid,
      isDeleted: false,
    };

    if (options.startDate || options.endDate) {
      const dateFilter: Record<string, Date> = {};
      if (options.startDate) dateFilter.$gte = new Date(options.startDate);
      if (options.endDate) dateFilter.$lte = new Date(options.endDate);
      filter.date = dateFilter;
    }

    const txns = await Transaction.find(filter).lean();

    let totalExpenseMinor = 0;
    let totalIncomeMinor = 0;
    let essentialMinor = 0;
    let discretionaryMinor = 0;
    let otherMinor = 0;

    const expenseCategoryMap = new Map<
      string,
      {
        id: string;
        name: string;
        type: CategoryType;
        classification: CategoryClassification;
        color: string;
        icon: string;
        amountMinor: number;
        count: number;
        subcategories: Map<string, { amountMinor: number; count: number }>;
      }
    >();

    for (const tx of txns) {
      if (tx.type === 'INCOME') {
        totalIncomeMinor += tx.amount;
        continue;
      }
      if (tx.type !== 'EXPENSE') continue;

      totalExpenseMinor += tx.amount;
      const catName = tx.category || 'Other Expense';
      const catMeta = categoryMap.get(catName.toLowerCase());
      const classification = catMeta?.classification || 'ESSENTIAL';

      if (classification === 'ESSENTIAL') essentialMinor += tx.amount;
      else if (classification === 'DISCRETIONARY') discretionaryMinor += tx.amount;
      else otherMinor += tx.amount;

      if (!expenseCategoryMap.has(catName)) {
        expenseCategoryMap.set(catName, {
          id: catMeta?._id ? catMeta._id.toString() : catName,
          name: catName,
          type: 'EXPENSE',
          classification,
          color: catMeta?.color || '#EF4444',
          icon: catMeta?.icon || 'Utensils',
          amountMinor: 0,
          count: 0,
          subcategories: new Map(),
        });
      }

      const entry = expenseCategoryMap.get(catName)!;
      entry.amountMinor += tx.amount;
      entry.count += 1;

      if (tx.subcategory) {
        const subName = tx.subcategory;
        if (!entry.subcategories.has(subName)) {
          entry.subcategories.set(subName, { amountMinor: 0, count: 0 });
        }
        const subEntry = entry.subcategories.get(subName)!;
        subEntry.amountMinor += tx.amount;
        subEntry.count += 1;
      }
    }

    const totalExpense = fromMinorUnits(totalExpenseMinor);
    const totalIncome = fromMinorUnits(totalIncomeMinor);
    const essentialSpending = fromMinorUnits(essentialMinor);
    const discretionarySpending = fromMinorUnits(discretionaryMinor);
    const otherSpending = fromMinorUnits(otherMinor);

    const essentialRatio =
      totalExpense > 0 ? Math.round((essentialSpending / totalExpense) * 1000) / 10 : 0;
    const discretionaryRatio =
      totalExpense > 0 ? Math.round((discretionarySpending / totalExpense) * 1000) / 10 : 0;

    const breakdown = Array.from(expenseCategoryMap.values())
      .map((item) => {
        const amount = fromMinorUnits(item.amountMinor);
        const percentage = totalExpense > 0 ? Math.round((amount / totalExpense) * 1000) / 10 : 0;
        const subcategories = Array.from(item.subcategories.entries()).map(([subName, subData]) => {
          const subAmount = fromMinorUnits(subData.amountMinor);
          const subPct = amount > 0 ? Math.round((subAmount / amount) * 1000) / 10 : 0;
          return {
            name: subName,
            amount: subAmount,
            percentage: subPct,
            transactionCount: subData.count,
          };
        });

        return {
          id: item.id,
          name: item.name,
          type: item.type,
          classification: item.classification,
          color: item.color,
          icon: item.icon,
          amount,
          percentage,
          transactionCount: item.count,
          subcategories,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    const topCategories = breakdown.slice(0, 5).map((b) => ({
      name: b.name,
      amount: b.amount,
      percentage: b.percentage,
      color: b.color,
      icon: b.icon,
      classification: b.classification,
    }));

    return {
      totalExpense,
      totalIncome,
      essentialSpending,
      discretionarySpending,
      otherSpending,
      essentialRatio,
      discretionaryRatio,
      categoryBreakdown: breakdown,
      topCategories,
    };
  },
};
