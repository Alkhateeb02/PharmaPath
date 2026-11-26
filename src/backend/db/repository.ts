import { isSupabaseConfigured, getSupabaseAdminClient } from './client';
import { UserEntity, PharmacyDetailsEntity } from '../services/auth.service';
import { OpportunityEntity } from '../services/opportunity.service';
import { ApplicationEntity } from '../services/application.service';

/**
 * Database repository that interacts with PostgreSQL / Supabase tables
 * when environment variables are set, falling back to in-memory store in dev.
 */
export class SupabaseRepository {
  private client = getSupabaseAdminClient();

  // Users
  async findUserByEmail(email: string): Promise<UserEntity | null> {
    if (!this.client) return null;
    const { data, error } = await this.client
      .from('users')
      .select('*')
      .eq('email', email.toLowerCase())
      .single();

    if (error || !data) return null;
    return {
      id: data.id,
      email: data.email,
      passwordHash: data.password_hash,
      fullName: data.full_name,
      accountType: data.account_type,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }

  async createUser(user: UserEntity): Promise<void> {
    if (!this.client) return;
    const { error } = await this.client.from('users').insert({
      id: user.id,
      email: user.email,
      password_hash: user.passwordHash,
      full_name: user.fullName,
      account_type: user.accountType,
      created_at: user.createdAt.toISOString(),
      updated_at: user.updatedAt.toISOString(),
    });
    if (error) throw new Error(`DB Error creating user: ${error.message}`);
  }

  // Pharmacy Details
  async findPharmacyByCoordinatorId(coordinatorId: string): Promise<PharmacyDetailsEntity | null> {
    if (!this.client) return null;
    const { data, error } = await this.client
      .from('pharmacy_details')
      .select('*')
      .eq('coordinator_id', coordinatorId)
      .single();

    if (error || !data) return null;
    return {
      id: data.id,
      coordinatorId: data.coordinator_id,
      pharmacyName: data.pharmacy_name,
      licenseNumber: data.license_number,
      city: data.city,
      detailedAddress: data.detailed_address,
      contactPhone: data.contact_phone,
      contactEmail: data.contact_email,
      description: data.description,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }

  async createPharmacy(pharmacy: PharmacyDetailsEntity): Promise<void> {
    if (!this.client) return;
    const { error } = await this.client.from('pharmacy_details').insert({
      id: pharmacy.id,
      coordinator_id: pharmacy.coordinatorId,
      pharmacy_name: pharmacy.pharmacyName,
      license_number: pharmacy.licenseNumber,
      city: pharmacy.city,
      detailed_address: pharmacy.detailedAddress,
      contact_phone: pharmacy.contactPhone,
      contact_email: pharmacy.contactEmail,
      description: pharmacy.description,
      created_at: pharmacy.createdAt.toISOString(),
      updated_at: pharmacy.updatedAt.toISOString(),
    });
    if (error) throw new Error(`DB Error creating pharmacy: ${error.message}`);
  }

  // Opportunities
  async listActiveOpportunities(): Promise<OpportunityEntity[]> {
    if (!this.client) return [];
    const { data, error } = await this.client
      .from('training_opportunities')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((d: any) => ({
      id: d.id,
      slug: d.slug,
      coordinatorId: d.coordinator_id,
      pharmacyId: d.pharmacy_id,
      title: d.title_ar,
      titleEn: d.title_en || d.title_ar,
      sector: d.sector,
      city: d.city,
      detailedLocation: d.detailed_location_ar,
      detailedLocationEn: d.detailed_location_en || d.detailed_location_ar,
      availableSeats: d.available_seats,
      totalSeats: d.total_seats,
      shiftType: d.shift_type,
      focusArea: d.focus_area,
      scheduleAndHours: d.schedule_and_hours_ar,
      scheduleAndHoursEn: d.schedule_and_hours_en || d.schedule_and_hours_ar,
      startDate: d.start_date,
      endDate: d.end_date,
      programSummary: d.program_summary_ar,
      programSummaryEn: d.program_summary_en || d.program_summary_ar,
      requirements: d.requirements_ar || [],
      requirementsEn: d.requirements_en || [],
      status: d.status,
      createdAt: new Date(d.created_at),
      updatedAt: new Date(d.updated_at),
    }));
  }

  // Execute RPC for accept_application
  async acceptApplicationRPC(
    applicationId: string,
    coordinatorId: string,
    decisionNote?: string
  ): Promise<any> {
    if (!this.client) return null;
    const { data, error } = await this.client.rpc('accept_application', {
      p_application_id: applicationId,
      p_coordinator_id: coordinatorId,
      p_decision_note: decisionNote || null,
    });
    if (error) throw new Error(`RPC Error: ${error.message}`);
    return data;
  }
}

export const dbRepository = new SupabaseRepository();
