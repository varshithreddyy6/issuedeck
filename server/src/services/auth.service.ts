import bcrypt from 'bcryptjs';
import type { Types } from 'mongoose';
import { User } from '../models/user.model';
import { AppError } from '../utils/AppError';
import { signToken } from '../utils/jwt';
import type { LoginInput, RegisterInput } from '../validators/auth.validators';

const SALT_ROUNDS = 10;

export interface AuthResult {
  user: { id: string; name: string; email: string };
  token: string;
}

function toAuthResult(
  user: { _id: Types.ObjectId; name: string; email: string },
  token?: string,
): AuthResult {
  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
    },
    token: token ?? signToken(user._id.toString()),
  };
}

/** Register a new user with a hashed password. */
export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await User.findOne({ email: input.email }).lean();
  if (existing) {
    throw AppError.conflict('An account with that email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const user = await User.create({
    name: input.name,
    email: input.email,
    password: passwordHash,
  });

  return toAuthResult(user);
}

/**
 * Authenticate a user. The generic error message avoids revealing whether
 * the email exists (user enumeration protection).
 */
export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await User.findOne({ email: input.email }).select('+password');
  const invalid = AppError.unauthorized('Invalid email or password');

  if (!user) throw invalid;

  const matches = await bcrypt.compare(input.password, user.password);
  if (!matches) throw invalid;

  return toAuthResult(user);
}

/** Fetch the authenticated user's profile. */
export async function getProfile(userId: string) {
  const user = await User.findById(userId).lean();
  if (!user) throw AppError.notFound('User not found');
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}
