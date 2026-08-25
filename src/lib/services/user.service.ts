import connectDB from '@/lib/db';
import User from '@/lib/db/models/User';
import { Errors } from '@/lib/utils/errors';
import type { ProfileUpdateInput } from '@/lib/validation/auth.schema';

// Explicitly allowed fields to prevent mass assignment
const ALLOWED_UPDATE_FIELDS: (keyof ProfileUpdateInput)[] = [
  'name',
  'currency',
  'timezone',
  'dateFormat',
  'weekStart',
  'dashPeriod',
];

export const UserService = {
  /**
   * Get user profile by ID (authenticated user only)
   */
  async getProfile(userId: string) {
    await connectDB();
    const user = await User.findById(userId)
      .select('-password')
      .lean();
    if (!user) throw Errors.notFound('User');
    return user;
  },

  /**
   * Update user profile — only allowed fields
   */
  async updateProfile(userId: string, input: ProfileUpdateInput) {
    await connectDB();

    // Build update object from ONLY allowed fields
    const updateData: Partial<ProfileUpdateInput> = {};
    for (const field of ALLOWED_UPDATE_FIELDS) {
      if (input[field] !== undefined) {
        (updateData as Record<string, unknown>)[field] = input[field];
      }
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, runValidators: true, select: '-password' }
    ).lean();

    if (!user) throw Errors.notFound('User');
    return user;
  },
};
