import {
  CreateOpportunityInput,
  UpdateOpportunityInput,
  CreateOpportunitySchema,
  UpdateOpportunitySchema,
} from '../validators/opportunity.validators';

export interface OpportunityEntity {
  id: string;
  slug?: string;
  coordinatorId: string;
  pharmacyId: string;
  title: string;
  titleEn?: string;
  sector: 'community' | 'hospital' | 'company' | 'factory';
  city: 'amman' | 'irbid' | 'zarqa' | 'salt' | 'aqaba' | 'madaba';
  detailedLocation: string;
  detailedLocationEn?: string;
  availableSeats: number;
  totalSeats: number;
  shiftType: 'morning' | 'evening' | 'flexible';
  focusArea: 'counseling' | 'clinical' | 'regulatory' | 'quality' | 'compounding';
  scheduleAndHours: string;
  scheduleAndHoursEn?: string;
  startDate: string; // ISO date
  endDate: string; // ISO date
  programSummary: string;
  programSummaryEn?: string;
  requirements: string[];
  requirementsEn?: string[];
  status: 'active' | 'archived' | 'deleted';
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

export class OpportunityService {
  private opportunities: Map<string, OpportunityEntity> = new Map();

  constructor(initialData: OpportunityEntity[] = []) {
    initialData.forEach((opp) => this.opportunities.set(opp.id, opp));
  }

  create(coordinatorId: string, pharmacyId: string, rawInput: unknown): OpportunityEntity {
    const input: CreateOpportunityInput = CreateOpportunitySchema.parse(rawInput);
    const now = new Date();
    const id = crypto.randomUUID();

    const opportunity: OpportunityEntity = {
      id,
      coordinatorId,
      pharmacyId,
      title: input.title,
      titleEn: input.titleEn || input.title, // Bilingual single-language fallback
      sector: input.sector,
      city: input.city,
      detailedLocation: input.detailedLocation,
      detailedLocationEn: input.detailedLocationEn || input.detailedLocation,
      availableSeats: input.availableSeats,
      totalSeats: input.availableSeats,
      shiftType: input.shiftType,
      focusArea: input.focusArea,
      scheduleAndHours: input.scheduleAndHours,
      scheduleAndHoursEn: input.scheduleAndHoursEn || input.scheduleAndHours,
      startDate: input.startDate,
      endDate: input.endDate,
      programSummary: input.programSummary,
      programSummaryEn: input.programSummaryEn || input.programSummary,
      requirements: input.requirements,
      requirementsEn: input.requirementsEn || input.requirements,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    this.opportunities.set(id, opportunity);
    return opportunity;
  }

  getById(id: string): OpportunityEntity | null {
    const opp = this.opportunities.get(id);
    if (!opp || opp.status === 'deleted') return null;
    return opp;
  }

  listActive(filters?: { sector?: string; city?: string; shiftType?: string }): OpportunityEntity[] {
    return Array.from(this.opportunities.values()).filter((opp) => {
      if (opp.status !== 'active') return false;
      if (filters?.sector && opp.sector !== filters.sector) return false;
      if (filters?.city && opp.city !== filters.city) return false;
      if (filters?.shiftType && opp.shiftType !== filters.shiftType) return false;
      return true;
    });
  }

  softDelete(id: string, coordinatorId: string): void {
    const opp = this.opportunities.get(id);
    if (!opp) throw new Error('Opportunity not found');
    if (opp.coordinatorId !== coordinatorId) {
      throw new Error('Unauthorized: You do not own this opportunity');
    }

    opp.status = 'deleted';
    opp.deletedAt = new Date();
    opp.updatedAt = new Date();
    this.opportunities.set(id, opp);
  }

  decrementSeats(id: string): void {
    const opp = this.opportunities.get(id);
    if (!opp) throw new Error('Opportunity not found');
    if (opp.availableSeats <= 0) {
      throw new Error('No available seats remaining');
    }
    opp.availableSeats -= 1;
    opp.updatedAt = new Date();
    this.opportunities.set(id, opp);
  }

  incrementSeats(id: string): void {
    const opp = this.opportunities.get(id);
    if (!opp) throw new Error('Opportunity not found');
    if (opp.availableSeats < opp.totalSeats) {
      opp.availableSeats += 1;
      opp.updatedAt = new Date();
      this.opportunities.set(id, opp);
    }
  }
}
