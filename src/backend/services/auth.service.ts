import { RegisterInput, LoginInput, RegisterSchema, LoginSchema } from '../validators/auth.validators';
import { hashPassword, comparePassword } from '../security/password';
import { signToken, JWTPayload } from '../security/jwt';

export interface UserEntity {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  accountType: 'student' | 'coordinator' | 'admin';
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
 * In-memory repository interface / fallback layer for AuthService
 */
export class AuthService {
  private users: Map<string, UserEntity> = new Map();
  private pharmacies: Map<string, PharmacyDetailsEntity> = new Map();

  constructor(initialUsers: UserEntity[] = [], initialPharmacies: PharmacyDetailsEntity[] = []) {
    initialUsers.forEach((u) => this.users.set(u.email.toLowerCase(), u));
    initialPharmacies.forEach((p) => this.pharmacies.set(p.coordinatorId, p));
  }

  async register(rawInput: unknown): Promise<{ user: Omit<UserEntity, 'passwordHash'>; token: string }> {
    const input: RegisterInput = RegisterSchema.parse(rawInput);
    const normalizedEmail = input.email.toLowerCase();

    if (this.users.has(normalizedEmail)) {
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

    this.users.set(normalizedEmail, user);

    // If coordinator, automatically initialize pharmacy profile
    if (input.accountType === 'coordinator') {
      const pharmacy: PharmacyDetailsEntity = {
        id: crypto.randomUUID(),
        coordinatorId: userId,
        pharmacyName: input.pharmacyName || `${input.fullName}'s Pharmacy`,
        licenseNumber: null,
        city: input.city || 'amman',
        detailedAddress: input.detailedAddress || '',
        contactPhone: input.contactPhone || '',
        contactEmail: normalizedEmail, // Strictly synced to coordinator's email
        description: null,
        createdAt: now,
        updatedAt: now,
      };
      this.pharmacies.set(userId, pharmacy);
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

    const user = this.users.get(normalizedEmail);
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

  getUserByEmail(email: string): UserEntity | undefined {
    return this.users.get(email.toLowerCase());
  }

  getUserById(id: string): UserEntity | undefined {
    return Array.from(this.users.values()).find((u) => u.id === id);
  }

  getPharmacyByCoordinatorId(coordinatorId: string): PharmacyDetailsEntity | undefined {
    return this.pharmacies.get(coordinatorId);
  }
}
