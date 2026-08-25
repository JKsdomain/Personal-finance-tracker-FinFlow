import bcrypt from 'bcryptjs';
import connectDB from '@/lib/db';
import User from '@/lib/db/models/User';
import { Errors } from '@/lib/utils/errors';
import type { RegisterInput, LoginInput } from '@/lib/validation/auth.schema';

const SALT_ROUNDS = 12;

export const AuthService = {
  /**
   * Register a new user
   */
  async register(input: RegisterInput) {
    await connectDB();

    // Check for duplicate email
    const existing = await User.findOne({ email: input.email }).lean();
    if (existing) throw Errors.emailExists();

    // Hash password
    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

    const user = await User.create({
      name: input.name,
      email: input.email,
      password: passwordHash,
      currency: input.currency || 'INR',
      timezone: input.timezone || 'Asia/Kolkata',
    });

    // Return safe user object (no password)
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      currency: user.currency,
      timezone: user.timezone,
    };
  },

  /**
   * Login user — returns safe user object if credentials valid
   */
  async login(input: LoginInput) {
    await connectDB();

    // Select password explicitly (hidden by default)
    const user = await User.findOne({ email: input.email }).select('+password');

    // Use constant-time comparison via bcrypt even if user not found
    // This prevents timing-based email enumeration
    const dummyHash = '$2b$12$dummyhashforpreventingtimingattackonuserenum';
    const passwordToCompare = user?.password || dummyHash;
    const isValid = await bcrypt.compare(input.password, passwordToCompare);

    if (!user || !isValid) {
      throw Errors.invalidCredentials();
    }

    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      currency: user.currency,
      timezone: user.timezone,
    };
  },

  /**
   * Verify a user exists by ID (for session validation)
   */
  async verifyUser(userId: string) {
    await connectDB();
    const user = await User.findById(userId).select('_id name email').lean();
    if (!user) throw Errors.unauthorized();
    return user;
  },
};
