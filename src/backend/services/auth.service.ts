import { RegisterInput, LoginInput, RegisterSchema, LoginSchema } from '../validators/auth.validators';
import { hashPassword, comparePassword } from '../security/password';
import { signToken, JWTPayload } from '../security/jwt';
import { dbRepository } from '../db/repository';
import { isSupabaseConfigured } from '../db/client';
import { ProfileUpdateSchema, ProfileUpdateInput } from '../validators/profile.validators';

export interface UserEntity {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  accountType: 'student' | 'coordinator' | 'admin';
  city?: string;
  preferredSector?: 'community' | 'hospital' | 'company' | 'factory';
  createdAt: Date;
  updatedAt: Date;
}

export interface PharmacyDetailsEntity {
  id: string;
  coordinatorId: string;
  pharmacyName: string;
  licenseNumber?: string | null;
  city: string;
  detailedAddress: string;
  contactPhone: string;
  contactEmail: string;
  description?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * AuthService with database integration
 * Uses Supabase when configured, falls back to in-memory for development
 */
export class AuthService {
  private users: Map<string, UserEntity> = new Map();
  private pharmacies: Map<string, PharmacyDetailsEntity> = new Map();
  private useDb: boolean;

  constructor(initialUsers: UserEntity[] = [], initialPharmacies: PharmacyDetailsEntity[] = []) {
    this.useDb = isSupabaseConfigured();

    if (!this.useDb) {
      // Fall back to in-memory storage in development
      initialUsers.forEach((u) => this.users.set(u.email.toLowerCase(), u));
      initialPharmacies.forEach((p) => this.pharmacies.set(p.coordinatorId, p));
    }
  }

  async register(rawInput: unknown): Promise<{ user: Omit<UserEntity, 'passwordHash'>; token: string }> {
    const input: RegisterInput = RegisterSchema.parse(rawInput);
    const normalizedEmail = input.email.toLowerCase();

    // Check if user exists (from memory or DB)
    const existingUser = this.useDb ? dbRepository.findUserByEmail(normalizedEmail) : this.users.get(normalizedEmail);
    if (existingUser) {
      throw new Error('An account with this email already exists');
    }

    const hashedPassword = await hashPassword(input.password);
    const userId = crypto.randomUUID();
    const now = new Date();

    const user: UserEntity = {
      id: userId,
      email: normalizedEmail,
      passwordHash: hashedPassword,
      fullName: input.fullName,
      accountType: input.accountType,
      createdAt: now,
      updatedAt: now,
    };

    if (this.useDb) {
      // Try database first, fallback to memory
      try {
        await dbRepository.createUser(user);
      } catch {
        // Fall back to in-memory
        this.users.set(normalizedEmail, user);
      }
    } else {
      this.users.set(normalizedEmail, user);
    }

    // If coordinator, create pharmacy profile
    if (input.accountType === 'coordinator') {
      const pharmacy: PharmacyDetailsEntity = {
        id: crypto.randomUUID(),
        coordinatorId: userId,
        pharmacyName: input.pharmacyName || `${input.fullName}'s Pharmacy`,
        licenseNumber: null,
        city: input.city || 'amman',
        detailedAddress: input.detailedAddress || '',
        contactPhone: input.contactPhone || '',
        contactEmail: normalizedEmail,
        description: null,
        createdAt: now,
        updatedAt: now,
      };

      if (this.useDb) {
        try {
          await dbRepository.createPharmacy(pharmacy);
          this.pharmacies.set(userId, pharmacy);
        } catch {
          this.pharmacies.set(userId, pharmacy);
        }
      } else {
        this.pharmacies.set(userId, pharmacy);
      }
    }

    const payload: JWTPayload = {
      userId: user.id,
      email: user.email,
      role: user.accountType,
    };

    const token = signToken(payload);
    const { passwordHash: _, ...safeUser } = user;
    return { user: safeUser, token };
  }

  async login(rawInput: unknown): Promise<{ user: Omit<UserEntity, 'passwordHash'>; token: string }> {
    const input: LoginInput = LoginSchema.parse(rawInput);
    const normalizedEmail = input.email.toLowerCase();

    // Get user from DB or memory
    let user: UserEntity | null | undefined;
    if (this.useDb) {
      user = await dbRepository.findUserByEmail(normalizedEmail);
    } else {
      user = this.users.get(normalizedEmail);
    }

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Role check: Enforce role tab consistency
    if (input.expectedRole && user.accountType !== input.expectedRole) {
      throw new Error(
        `This account is registered as a ${user.accountType}. Please select the correct tab.`
      );
    }

    const isMatch = await comparePassword(input.password, user.passwordHash);
    if (!isMatch) {
      throw new Error('Invalid email or password');
    }

    const payload: JWTPayload = {
      userId: user.id,
      email: user.email,
      role: user.accountType,
    };

    const token = signToken(payload);
    const { passwordHash: _, ...safeUser } = user;
    return { user: safeUser, token };
  }

  async getUserByEmail(email: string): Promise<UserEntity | undefined> {
    if (this.useDb) {
      return (await dbRepository.findUserByEmail(email.toLowerCase())) || undefined;
    }
    return this.users.get(email.toLowerCase());
  }

  async getUserById(id: string): Promise<UserEntity | undefined> {
    if (this.useDb) {
      return (await dbRepository.getUserById(id)) || undefined;
    }
    return Array.from(this.users.values()).find((u) => u.id === id);
  }

  async getPharmacyByCoordinatorId(coordinatorId: string): Promise<PharmacyDetailsEntity | undefined> {
    if (this.useDb) {
      return (await dbRepository.findPharmacyByCoordinatorId(coordinatorId)) || undefined;
    }
    return this.pharmacies.get(coordinatorId);
  }

  async updateProfile(userId: string, rawInput: unknown): Promise<UserEntity> {
    const input: ProfileUpdateInput = ProfileUpdateSchema.parse(rawInput);

    // Get user from DB or memory
    let user: UserEntity | null | undefined;
    if (this.useDb) {
      user = await dbRepository.getUserById(userId);
      if (!user) throw new Error('User not found');
    } else {
      user = Array.from(this.users.values()).find((u) => u.id === userId) || null;
      if (!user) throw new Error('User not found');
    }

    // Update allowed fields
    if (input.fullName !== undefined) user.fullName = input.fullName;
    if (input.city !== undefined) user.city = input.city;
    if (input.preferredSector !== undefined) user.preferredSector = input.preferredSector;
    user.updatedAt = new Date();

    // Update in DB or memory
    if (this.useDb) {
      try {
        await dbRepository.updateUser(userId, user);
      } catch {
        // Fall back to in-memory
      }
    }

    this.users.set(user.email.toLowerCase(), user);
    return user;
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await this.getUserById(userId);
    if (!user) throw new Error('User not found');

    // Verify current password
    const { comparePassword } = await import('../security/password');
    const isCurrentValid = await comparePassword(currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const newPasswordHash = await hashPassword(newPassword);

    const updatedUser: UserEntity = {
      ...user,
      passwordHash: newPasswordHash,
      updatedAt: new Date(),
    };

    if (this.useDb) {
      try {
        await dbRepository.updateUser(userId, updatedUser);
      } catch {
        // Fall back to in-memory
      }
    }

    // Update in-memory store
    this.users.set(user.email.toLowerCase(), updatedUser);
  }
}