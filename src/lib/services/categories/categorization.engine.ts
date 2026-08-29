import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import CategoryRule, { ICategoryRule } from '@/lib/db/models/CategoryRule';

export interface CategorizationResult {
  category: string;
  subcategory?: string;
  matchedRuleId: string;
  matchedRuleName: string;
}

export const CategorizationEngine = {
  /**
   * Matches a transaction description / notes / paymentMethod against user's active rules in priority order
   */
  async evaluate(
    userId: string,
    data: { description: string; notes?: string; paymentMethod?: string }
  ): Promise<CategorizationResult | null> {
    await connectDB();
    const uid = new mongoose.Types.ObjectId(userId);

    const rules = (await CategoryRule.find({ userId: uid, isActive: true })
      .sort({ priority: -1, createdAt: -1 })
      .lean()) as unknown as ICategoryRule[];

    if (!rules.length) return null;

    for (const rule of rules) {
      let targetText = '';
      if (rule.field === 'DESCRIPTION') targetText = data.description || '';
      else if (rule.field === 'NOTES') targetText = data.notes || '';
      else if (rule.field === 'PAYMENT_METHOD') targetText = data.paymentMethod || '';

      if (!targetText) continue;

      const normalizedTarget = targetText.toLowerCase().trim();
      const normalizedMatch = (rule.matchValue || '').toLowerCase().trim();
      let isMatch = false;

      switch (rule.condition) {
        case 'CONTAINS':
          isMatch = normalizedTarget.includes(normalizedMatch);
          break;
        case 'EQUALS':
          isMatch = normalizedTarget === normalizedMatch;
          break;
        case 'STARTS_WITH':
          isMatch = normalizedTarget.startsWith(normalizedMatch);
          break;
        case 'ENDS_WITH':
          isMatch = normalizedTarget.endsWith(normalizedMatch);
          break;
        case 'REGEX':
          try {
            const regex = new RegExp(rule.matchValue, 'i');
            isMatch = regex.test(targetText);
          } catch {
            isMatch = false;
          }
          break;
        default:
          isMatch = false;
      }

      if (isMatch && rule.targetCategoryName) {
        return {
          category: rule.targetCategoryName,
          subcategory: rule.targetSubcategoryName || undefined,
          matchedRuleId: rule._id.toString(),
          matchedRuleName: rule.name,
        };
      }
    }

    return null;
  },
};
