import {
  CreateOpportunityInput,
  UpdateOpportunityInput,
  CreateOpportunitySchema,
  UpdateOpportunitySchema,
  OpportunityFilterInput,
} from '../validators/opportunity.validators';
import { dbRepository } from '../db/repository';
import { isDatabaseConfigured } from '../db/client';
import * as pgDb from '../db/postgresql';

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
  startDate: string;
  endDate: string;
  programSummary: string;
  programSummaryEn?: string;
  requirements: string[];
  requirementsEn?: string[];
  status: 'active' | 'archived' | 'deleted';
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

function toDateOnly(val: unknown): string {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().split('T')[0];
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.split('T')[0];
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? str : parsed.toISOString().split('T')[0];
}

function isOpportunityOpenForStudents(opp: OpportunityEntity): boolean {
  if (opp.status !== 'active') return false;
  if (opp.availableSeats <= 0) return false;
  const today = new Date().toISOString().split('T')[0];
  const start = toDateOnly(opp.startDate);
  if (start && today >= start) return false;
  return true;
}

export class OpportunityService {
  private opportunities: Map<string, OpportunityEntity> = new Map();
  private useDb: boolean;

  constructor(initialData: OpportunityEntity[] = []) {
    this.useDb = isDatabaseConfigured();

    if (!this.useDb && initialData) {
      initialData.forEach((opp) => this.opportunities.set(opp.id, opp));
    }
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
      titleEn: input.titleEn || input.title,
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

    if (this.useDb) {
      pgDb.createOpportunity(opportunity);
    } else {
      this.opportunities.set(id, opportunity);
    }

    return opportunity;
  }

  async getById(id: string): Promise<OpportunityEntity | null> {
    if (this.useDb) {
      return await pgDb.getOpportunityById(id);
    }
    const opp = this.opportunities.get(id);
    if (!opp || opp.status === 'deleted') return null;
    return opp;
  }

  async listActive(filters?: { sector?: string; city?: string; shiftType?: string }): Promise<OpportunityEntity[]> {
    if (this.useDb) {
      // Get all active opportunities from DB, then filter
      const allActive = await pgDb.listActiveOpportunities();
      return allActive.filter((opp) => {
        if (!isOpportunityOpenForStudents(opp)) return false;
        if (filters?.sector && opp.sector !== filters.sector) return false;
        if (filters?.city && opp.city !== filters.city) return false;
        if (filters?.shiftType && opp.shiftType !== filters.shiftType) return false;
        return true;
      });
    }
    return Array.from(this.opportunities.values()).filter((opp) => {
      if (!isOpportunityOpenForStudents(opp)) return false;
      if (filters?.sector && opp.sector !== filters.sector) return false;
      if (filters?.city && opp.city !== filters.city) return false;
      if (filters?.shiftType && opp.shiftType !== filters.shiftType) return false;
      return true;
    });
  }

  /**
   * List all opportunities owned by a coordinator
   */
  async listByCoordinator(coordinatorId: string, filters?: { status?: 'active' | 'archived' | 'deleted' }): Promise<OpportunityEntity[]> {
    if (this.useDb) {
      return await pgDb.listOpportunitiesByCoordinator(coordinatorId, filters);
    }
    return Array.from(this.opportunities.values()).filter((opp) => {
      if (opp.coordinatorId !== coordinatorId) return false;
      if (filters?.status && opp.status !== filters.status) return false;
      return true;
    });
  }

  /**
   * Full-text search for opportunities with advanced filtering
   */
  async search(query: string, filters: {
    sector?: string;
    city?: string;
    shiftType?: string;
    focusArea?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<{ items: OpportunityEntity[]; total: number }> {
    if (this.useDb) {
      return await pgDb.searchOpportunitysWithFilters({
        query,
        sector: filters.sector,
        city: filters.city,
        shiftType: filters.shiftType,
        focusArea: filters.focusArea,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        page: filters.page,
        limit: filters.limit,
      });
    }

    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const offset = (page - 1) * limit;

    let results = Array.from(this.opportunities.values()).filter((opp) => {
      if (!isOpportunityOpenForStudents(opp)) return false;

      if (query && query.trim()) {
        const searchTerm = query.toLowerCase().trim();
        const matchesTitle = opp.title.toLowerCase().includes(searchTerm);
        const matchesSummary = opp.programSummary.toLowerCase().includes(searchTerm);
        const matchesLocation = opp.detailedLocation.toLowerCase().includes(searchTerm);
        if (!matchesTitle && !matchesSummary && !matchesLocation) return false;
      }

      if (filters.sector && opp.sector !== filters.sector) return false;
      if (filters.city && opp.city !== filters.city) return false;
      if (filters.shiftType && opp.shiftType !== filters.shiftType) return false;
      if (filters.focusArea && opp.focusArea !== filters.focusArea) return false;
      if (filters.dateFrom && opp.startDate < filters.dateFrom) return false;
      if (filters.dateTo && opp.endDate > filters.dateTo) return false;

      return true;
    });

    return {
      items: results.slice(offset, offset + limit),
      total: results.length,
    };
  }

  async softDelete(id: string, coordinatorId: string): Promise<void> {
    const opp = await this.getById(id);
    if (!opp) throw new Error('Opportunity not found');
    if (opp.coordinatorId !== coordinatorId) {
      throw new Error('Unauthorized: You do not own this opportunity');
    }

    opp.status = 'deleted';
    opp.deletedAt = new Date();
    opp.updatedAt = new Date();

    if (this.useDb) {
      await pgDb.softDeleteOpportunity(id, coordinatorId);
    } else {
      this.opportunities.set(id, opp);
    }
  }

  async decrementSeats(id: string): Promise<void> {
    const opp = await this.getById(id);
    if (!opp) throw new Error('Opportunity not found');
    if (opp.availableSeats <= 0) {
      throw new Error('No available seats remaining');
    }
    opp.availableSeats -= 1;
    if (opp.availableSeats <= 0) {
      opp.availableSeats = 0;
      opp.status = 'archived';
    }
    opp.updatedAt = new Date();
    if (this.useDb) {
      await pgDb.updateOpportunity(id, {
        availableSeats: opp.availableSeats,
        status: opp.status,
      });
    }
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

  /**
   * Update an existing opportunity
   */
  async update(id: string, coordinatorId: string, rawInput: unknown): Promise<OpportunityEntity> {
    const input: UpdateOpportunityInput = UpdateOpportunitySchema.parse(rawInput);
    const opp = await this.getById(id);

    if (!opp) throw new Error('Opportunity not found');
    if (opp.coordinatorId !== coordinatorId) {
      throw new Error('Unauthorized: You do not own this opportunity');
    }

    let acceptedCount = 0;
    if (this.useDb) {
      const res = await pgDb.query(
        `SELECT COUNT(*)::int AS count FROM applications WHERE opportunity_id = $1 AND status = 'accepted'`,
        [id]
      );
      acceptedCount = res.rows[0]?.count ?? 0;
    }

    // Rule A: Cannot manually deactivate an opportunity that has accepted students
    if (input.status === 'archived' && opp.status !== 'archived' && acceptedCount > 0) {
      throw new Error('Cannot deactivate an opportunity that already has accepted students');
    }

    // Rule C: Reactivating an expired/started opportunity requires valid future dates
    if (input.status === 'active' && opp.status === 'archived') {
      const today = new Date().toISOString().split('T')[0];
      const effectiveStart = toDateOnly(input.startDate ?? opp.startDate);
      const effectiveEnd = toDateOnly(input.endDate ?? opp.endDate);
      if ((effectiveEnd && today > effectiveEnd) || (effectiveStart && today >= effectiveStart)) {
        throw new Error('Please update start and end dates to reactivate an expired opportunity');
      }
      if ((input.availableSeats ?? opp.availableSeats) <= 0) {
        throw new Error('Available seats must be at least 1 to activate this opportunity');
      }
    }

    if (input.title !== undefined) opp.title = input.title;
    if (input.titleEn !== undefined) opp.titleEn = input.titleEn;
    if (input.sector !== undefined) opp.sector = input.sector;
    if (input.city !== undefined) opp.city = input.city;
    if (input.detailedLocation !== undefined) opp.detailedLocation = input.detailedLocation;
    if (input.detailedLocationEn !== undefined) opp.detailedLocationEn = input.detailedLocationEn;
    if (input.availableSeats !== undefined) opp.availableSeats = input.availableSeats;
    // Note: totalSeats is not in the update schema, keep existing
    if (input.shiftType !== undefined) opp.shiftType = input.shiftType;
    if (input.focusArea !== undefined) opp.focusArea = input.focusArea;
    if (input.scheduleAndHours !== undefined) opp.scheduleAndHours = input.scheduleAndHours;
    if (input.scheduleAndHoursEn !== undefined) opp.scheduleAndHoursEn = input.scheduleAndHoursEn;
    if (input.startDate !== undefined) opp.startDate = input.startDate;
    if (input.endDate !== undefined) opp.endDate = input.endDate;
    if (input.programSummary !== undefined) opp.programSummary = input.programSummary;
    if (input.programSummaryEn !== undefined) opp.programSummaryEn = input.programSummaryEn;
    if (input.requirements !== undefined) opp.requirements = input.requirements;
    if (input.requirementsEn !== undefined) opp.requirementsEn = input.requirementsEn;
    if (input.status !== undefined) opp.status = input.status;

    opp.updatedAt = new Date();

    if (this.useDb) {
      await pgDb.updateOpportunity(id, opp);
    } else {
      this.opportunities.set(id, opp);
    }

    return opp;
  }
}