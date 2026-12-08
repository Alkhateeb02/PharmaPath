import {
  PharmacyProfileUpdateInput,
  PharmacyProfileUpdateSchema,
} from '../validators/pharmacy.validators';
import { PharmacyDetailsEntity } from './auth.service';
import { dbRepository } from '../db/repository';
import { isDatabaseConfigured } from '../db/client';
import * as pgDb from '../db/postgresql';

export class PharmacyService {
  private pharmacies: Map<string, PharmacyDetailsEntity> = new Map();
  private useDb: boolean;

  constructor(initialData: PharmacyDetailsEntity[] = []) {
    this.useDb = isDatabaseConfigured();

    if (!this.useDb && initialData) {
      // Fall back to in-memory storage in development
      initialData.forEach((p) => this.pharmacies.set(p.coordinatorId, p));
    }
  }

  async getByCoordinatorId(coordinatorId: string): Promise<PharmacyDetailsEntity | null> {
    if (this.useDb) {
      const result = await pgDb.findPharmacyByCoordinatorId(coordinatorId);
      if (!result) return null;
      // Cache for subsequent calls
      this.pharmacies.set(coordinatorId, result);
      return result;
    }
    return this.pharmacies.get(coordinatorId) || null;
  }

  /**
   * List all pharmacies for public display with optional filtering
   */
  async listPublic(city?: string, query?: string): Promise<PharmacyDetailsEntity[]> {
    if (this.useDb) {
      const allPharmacies = await pgDb.listPharmacies();

      // Filter by city if provided
      if (city) {
        return allPharmacies.filter(p => p.city === city);
      }

      // Filter by search query if provided
      if (query) {
        const searchTerm = query.toLowerCase();
        return allPharmacies.filter(p =>
          p.pharmacyName?.toLowerCase().includes(searchTerm) ||
          p.description?.toLowerCase().includes(searchTerm) ||
          p.licenseNumber?.toLowerCase().includes(searchTerm)
        );
      }

      return allPharmacies;
    }

    // In-memory implementation
    const allPharmacies = Array.from(this.pharmacies.values());

    // Filter by city if provided
    if (city) {
      return allPharmacies.filter(p => p.city === city);
    }

    // Filter by search query if provided
    if (query) {
      const searchTerm = query.toLowerCase();
      return allPharmacies.filter(p =>
        p.pharmacyName?.toLowerCase().includes(searchTerm) ||
        p.description?.toLowerCase().includes(searchTerm) ||
        p.licenseNumber?.toLowerCase().includes(searchTerm)
      );
    }

    return allPharmacies;
  }

  async updateProfile(coordinatorId: string, rawInput: unknown): Promise<PharmacyDetailsEntity> {
    const input: PharmacyProfileUpdateInput = PharmacyProfileUpdateSchema.parse(rawInput);
    const pharmacy = await this.getByCoordinatorId(coordinatorId);
    if (!pharmacy) throw new Error('Pharmacy profile not found');

    if (input.pharmacyName !== undefined) pharmacy.pharmacyName = input.pharmacyName;
    if (input.licenseNumber !== undefined) pharmacy.licenseNumber = input.licenseNumber;
    if (input.city !== undefined) pharmacy.city = input.city;
    if (input.detailedAddress !== undefined) pharmacy.detailedAddress = input.detailedAddress;
    if (input.contactPhone !== undefined) pharmacy.contactPhone = input.contactPhone;
    if (input.description !== undefined) pharmacy.description = input.description;

    pharmacy.updatedAt = new Date();

    if (this.useDb) {
      await pgDb.updatePharmacy(coordinatorId, pharmacy);
    }

    this.pharmacies.set(coordinatorId, pharmacy);
    return pharmacy;
  }
}