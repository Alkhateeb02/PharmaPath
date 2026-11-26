import {
  PharmacyProfileUpdateInput,
  PharmacyProfileUpdateSchema,
} from '../validators/pharmacy.validators';
import { PharmacyDetailsEntity } from './auth.service';

export class PharmacyService {
  private pharmacies: Map<string, PharmacyDetailsEntity> = new Map();

  constructor(initialData: PharmacyDetailsEntity[] = []) {
    initialData.forEach((p) => this.pharmacies.set(p.coordinatorId, p));
  }

  getByCoordinatorId(coordinatorId: string): PharmacyDetailsEntity | null {
    return this.pharmacies.get(coordinatorId) || null;
  }

  updateProfile(coordinatorId: string, rawInput: unknown): PharmacyDetailsEntity {
    const input: PharmacyProfileUpdateInput = PharmacyProfileUpdateSchema.parse(rawInput);
    const pharmacy = this.pharmacies.get(coordinatorId);
    if (!pharmacy) {
      throw new Error('Pharmacy profile not found');
    }

    if (input.pharmacyName !== undefined) pharmacy.pharmacyName = input.pharmacyName;
    if (input.licenseNumber !== undefined) pharmacy.licenseNumber = input.licenseNumber;
    if (input.city !== undefined) pharmacy.city = input.city;
    if (input.detailedAddress !== undefined) pharmacy.detailedAddress = input.detailedAddress;
    if (input.contactPhone !== undefined) pharmacy.contactPhone = input.contactPhone;
    if (input.description !== undefined) pharmacy.description = input.description;

    pharmacy.updatedAt = new Date();
    this.pharmacies.set(coordinatorId, pharmacy);
    return pharmacy;
  }
}
