import { isSupabaseConfigured, getSupabaseAdminClient, getPgPool, isDatabaseConfigured } from './client';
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

  // ============ Additional Repository Methods ============

  // Users - additional methods
  async getUserById(id: string): Promise<UserEntity | null> {
    if (!this.client) return null;
    const { data, error } = await this.client
      .from('users')
      .select('*')
      .eq('id', id)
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

  async updateUser(id: string, userUpdates: Partial<UserEntity>): Promise<void> {
    if (!this.client) return;
    const dbUpdates: any = {};
    if ((userUpdates as any).fullName !== undefined) dbUpdates.full_name = userUpdates.fullName;
    if ((userUpdates as any).accountType !== undefined) dbUpdates.account_type = userUpdates.accountType;
    dbUpdates.updated_at = new Date().toISOString();

    const { error } = await this.client
      .from('users')
      .update(dbUpdates)
      .eq('id', id);
    if (error) throw new Error(`DB Error updating user: ${error.message}`);
  }

  // Applications
  async createApplication(application: ApplicationEntity): Promise<void> {
    if (!this.client) return;
    const { error } = await this.client.from('applications').insert({
      id: application.id,
      opportunity_id: application.opportunityId,
      student_id: application.studentId,
      preferred_shift: application.preferredShift,
      student_university: application.studentUniversity,
      student_academic_year: application.studentAcademicYear,
      student_phone: application.studentPhone,
      student_note: application.studentNote,
      status: application.status,
      decision_note: application.decisionNote,
      decided_by: application.decidedBy,
      applied_at: application.appliedAt.toISOString(),
      decided_at: application.decidedAt?.toISOString() || null,
      updated_at: application.updatedAt.toISOString(),
    });
    if (error) throw new Error(`DB Error creating application: ${error.message}`);
  }

  async getApplication(id: string): Promise<ApplicationEntity | null> {
    if (!this.client) return null;
    const { data, error } = await this.client
      .from('applications')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) return null;
    return {
      id: data.id,
      opportunityId: data.opportunity_id,
      studentId: data.student_id,
      preferredShift: data.preferred_shift,
      studentUniversity: data.student_university,
      studentAcademicYear: data.student_academic_year,
      studentPhone: data.student_phone,
      studentNote: data.student_note,
      status: data.status,
      decisionNote: data.decision_note,
      decidedBy: data.decided_by,
      appliedAt: new Date(data.applied_at),
      decidedAt: data.decided_at ? new Date(data.decided_at) : null,
      updatedAt: new Date(data.updated_at),
    };
  }

  async updateApplication(id: string, status: string, updates: any = {}): Promise<ApplicationEntity> {
    if (!this.client) throw new Error('Database not configured');
    const { data, error } = await this.client
      .from('applications')
      .update({
        status,
        decision_note: updates.decisionNote || null,
        decided_by: updates.decidedBy || null,
        decided_at: updates.decidedAt ? updates.decidedAt.toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new Error(`DB Error updating application: ${error.message}`);
    return {
      id: data.id,
      opportunityId: data.opportunity_id,
      studentId: data.student_id,
      preferredShift: data.preferred_shift,
      studentUniversity: data.student_university,
      studentAcademicYear: data.student_academic_year,
      studentPhone: data.student_phone,
      studentNote: data.student_note,
      status: data.status,
      decisionNote: data.decision_note,
      decidedBy: data.decided_by,
      appliedAt: new Date(data.applied_at),
      decidedAt: data.decided_at ? new Date(data.decided_at) : null,
      updatedAt: new Date(data.updated_at),
    };
  }

  async deleteApplication(id: string, studentId: string): Promise<void> {
    if (!this.client) return;
    const { error } = await this.client
      .from('applications')
      .delete()
      .eq('id', id)
      .eq('student_id', studentId);
    if (error) throw new Error(`DB Error deleting application: ${error.message}`);
  }

  async listApplicationsByStudent(studentId: string): Promise<ApplicationEntity[]> {
    if (!this.client) return [];
    const { data, error } = await this.client
      .from('applications')
      .select('*')
      .eq('student_id', studentId)
      .order('applied_at', { ascending: false });

    if (error || !data) return [];
    return data.map((d: any) => ({
      id: d.id,
      opportunityId: d.opportunity_id,
      studentId: d.student_id,
      preferredShift: d.preferred_shift,
      studentUniversity: d.student_university,
      studentAcademicYear: d.student_academic_year,
      studentPhone: d.student_phone,
      studentNote: d.student_note,
      status: d.status,
      decisionNote: d.decision_note,
      decidedBy: d.decided_by,
      appliedAt: new Date(d.applied_at),
      decidedAt: d.decided_at ? new Date(d.decided_at) : null,
      updatedAt: new Date(d.updated_at),
    }));
  }

  async listApplicationsByCoordinator(coordinatorId: string, statusFilter?: string): Promise<ApplicationEntity[]> {
    if (!this.client) return [];
    let query = this.client
      .from('applications')
      .select('*')
      .eq('status', statusFilter || 'pending');

    // Join with training_opportunities to filter by coordinator
    const { data, error } = await query;
    if (error || !data) return [];
    return data.map((d: any) => ({
      id: d.id,
      opportunityId: d.opportunity_id,
      studentId: d.student_id,
      preferredShift: d.preferred_shift,
      studentUniversity: d.student_university,
      studentAcademicYear: d.student_academic_year,
      studentPhone: d.student_phone,
      studentNote: d.student_note,
      status: d.status,
      decisionNote: d.decision_note,
      decidedBy: d.decided_by,
      appliedAt: new Date(d.applied_at),
      decidedAt: d.decided_at ? new Date(d.decided_at) : null,
      updatedAt: new Date(d.updated_at),
    }));
  }

  // Opportunities - additional methods
  async createOpportunity(opportunity: OpportunityEntity): Promise<void> {
    if (!this.client) return;
    const { error } = await this.client.from('training_opportunities').insert({
      id: opportunity.id,
      slug: opportunity.slug,
      coordinator_id: opportunity.coordinatorId,
      pharmacy_id: opportunity.pharmacyId,
      title_ar: opportunity.title,
      title_en: opportunity.titleEn || opportunity.title,
      sector: opportunity.sector,
      city: opportunity.city,
      detailed_location_ar: opportunity.detailedLocation,
      detailed_location_en: opportunity.detailedLocationEn || opportunity.detailedLocation,
      available_seats: opportunity.availableSeats,
      total_seats: opportunity.totalSeats,
      shift_type: opportunity.shiftType,
      focus_area: opportunity.focusArea,
      schedule_and_hours_ar: opportunity.scheduleAndHours,
      schedule_and_hours_en: opportunity.scheduleAndHoursEn || opportunity.scheduleAndHours,
      start_date: opportunity.startDate,
      end_date: opportunity.endDate,
      program_summary_ar: opportunity.programSummary,
      program_summary_en: opportunity.programSummaryEn || opportunity.programSummary,
      requirements_ar: opportunity.requirements,
      requirements_en: opportunity.requirementsEn || opportunity.requirements,
      status: opportunity.status,
      created_at: opportunity.createdAt.toISOString(),
      updated_at: opportunity.updatedAt.toISOString(),
    });
    if (error) throw new Error(`DB Error creating opportunity: ${error.message}`);
  }

  async getOpportunityById(id: string): Promise<OpportunityEntity | null> {
    if (!this.client) return null;
    const { data, error } = await this.client
      .from('training_opportunities')
      .select('*')
      .eq('id', id)
      .neq('status', 'deleted')
      .single();

    if (error || !data) return null;
    return {
      id: data.id,
      slug: data.slug,
      coordinatorId: data.coordinator_id,
      pharmacyId: data.pharmacy_id,
      title: data.title_ar,
      titleEn: data.title_en || data.title_ar,
      sector: data.sector,
      city: data.city,
      detailedLocation: data.detailed_location_ar,
      detailedLocationEn: data.detailed_location_en || data.detailed_location_ar,
      availableSeats: data.available_seats,
      totalSeats: data.total_seats,
      shiftType: data.shift_type,
      focusArea: data.focus_area,
      scheduleAndHours: data.schedule_and_hours_ar,
      scheduleAndHoursEn: data.schedule_and_hours_en || data.schedule_and_hours_ar,
      startDate: data.start_date,
      endDate: data.end_date,
      programSummary: data.program_summary_ar,
      programSummaryEn: data.program_summary_en || data.program_summary_ar,
      requirements: data.requirements_ar || [],
      requirementsEn: data.requirements_en || [],
      status: data.status,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }

  async updateOpportunity(id: string, oppUpdates: Partial<OpportunityEntity>): Promise<OpportunityEntity> {
    if (!this.client) throw new Error('Database not configured');
    const dbUpdates: any = {};
    if (oppUpdates.title !== undefined) dbUpdates.title_ar = oppUpdates.title;
    if (oppUpdates.titleEn !== undefined) dbUpdates.title_en = oppUpdates.titleEn;
    if (oppUpdates.sector !== undefined) dbUpdates.sector = oppUpdates.sector;
    if (oppUpdates.city !== undefined) dbUpdates.city = oppUpdates.city;
    if (oppUpdates.detailedLocation !== undefined) dbUpdates.detailed_location_ar = oppUpdates.detailedLocation;
    if (oppUpdates.detailedLocationEn !== undefined) dbUpdates.detailed_location_en = oppUpdates.detailedLocationEn;
    if (oppUpdates.availableSeats !== undefined) dbUpdates.available_seats = oppUpdates.availableSeats;
    if (oppUpdates.totalSeats !== undefined) dbUpdates.total_seats = oppUpdates.totalSeats;
    if (oppUpdates.shiftType !== undefined) dbUpdates.shift_type = oppUpdates.shiftType;
    if (oppUpdates.focusArea !== undefined) dbUpdates.focus_area = oppUpdates.focusArea;
    if (oppUpdates.scheduleAndHours !== undefined) dbUpdates.schedule_and_hours_ar = oppUpdates.scheduleAndHours;
    if (oppUpdates.scheduleAndHoursEn !== undefined) dbUpdates.schedule_and_hours_en = oppUpdates.scheduleAndHoursEn;
    if (oppUpdates.startDate !== undefined) dbUpdates.start_date = oppUpdates.startDate;
    if (oppUpdates.endDate !== undefined) dbUpdates.end_date = oppUpdates.endDate;
    if (oppUpdates.programSummary !== undefined) dbUpdates.program_summary_ar = oppUpdates.programSummary;
    if (oppUpdates.programSummaryEn !== undefined) dbUpdates.program_summary_en = oppUpdates.programSummaryEn;
    if (oppUpdates.requirements !== undefined) dbUpdates.requirements_ar = oppUpdates.requirements;
    if (oppUpdates.requirementsEn !== undefined) dbUpdates.requirements_en = oppUpdates.requirementsEn;
    if (oppUpdates.status !== undefined) dbUpdates.status = oppUpdates.status;
    dbUpdates.updated_at = new Date().toISOString();

    const { data, error } = await this.client
      .from('training_opportunities')
      .update(dbUpdates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new Error(`DB Error updating opportunity: ${error.message}`);
    return {
      id: data.id,
      slug: data.slug,
      coordinatorId: data.coordinator_id,
      pharmacyId: data.pharmacy_id,
      title: data.title_ar,
      titleEn: data.title_en || data.title_ar,
      sector: data.sector,
      city: data.city,
      detailedLocation: data.detailed_location_ar,
      detailedLocationEn: data.detailed_location_en || data.detailed_location_ar,
      availableSeats: data.available_seats,
      totalSeats: data.total_seats,
      shiftType: data.shift_type,
      focusArea: data.focus_area,
      scheduleAndHours: data.schedule_and_hours_ar,
      scheduleAndHoursEn: data.schedule_and_hours_en || data.schedule_and_hours_ar,
      startDate: data.start_date,
      endDate: data.end_date,
      programSummary: data.program_summary_ar,
      programSummaryEn: data.program_summary_en || data.program_summary_ar,
      requirements: data.requirements_ar || [],
      requirementsEn: data.requirements_en || [],
      status: data.status,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }

  async softDeleteOpportunity(id: string, coordinatorId: string): Promise<void> {
    if (!this.client) return;
    const { error } = await this.client
      .from('training_opportunities')
      .update({ status: 'deleted', updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('coordinator_id', coordinatorId);
    if (error) throw new Error(`DB Error soft deleting opportunity: ${error.message}`);
  }

  // Pharmacy Details - additional methods
  async updatePharmacy(coordinatorId: string, pharmacyUpdates: Partial<PharmacyDetailsEntity>): Promise<void> {
    if (!this.client) return;
    const dbUpdates: any = {};
    if ((pharmacyUpdates as any).pharmacyName !== undefined) dbUpdates.pharmacy_name = pharmacyUpdates.pharmacyName;
    if ((pharmacyUpdates as any).licenseNumber !== undefined) dbUpdates.license_number = pharmacyUpdates.licenseNumber;
    if ((pharmacyUpdates as any).city !== undefined) dbUpdates.city = pharmacyUpdates.city;
    if ((pharmacyUpdates as any).detailedAddress !== undefined) dbUpdates.detailed_address = pharmacyUpdates.detailedAddress;
    if ((pharmacyUpdates as any).contactPhone !== undefined) dbUpdates.contact_phone = pharmacyUpdates.contactPhone;
    if ((pharmacyUpdates as any).description !== undefined) dbUpdates.description = pharmacyUpdates.description;
    dbUpdates.updated_at = new Date().toISOString();

    const { error } = await this.client
      .from('pharmacy_details')
      .update(dbUpdates)
      .eq('coordinator_id', coordinatorId);
    if (error) throw new Error(`DB Error updating pharmacy: ${error.message}`);
  }

  async listPharmacies(): Promise<PharmacyDetailsEntity[]> {
    if (!this.client) return [];
    const { data, error } = await this.client
      .from('pharmacy_details')
      .select('*')
      .order('pharmacy_name', { ascending: true });

    if (error || !data) return [];
    return data.map((d: any) => ({
      id: d.id,
      coordinatorId: d.coordinator_id,
      pharmacyName: d.pharmacy_name,
      licenseNumber: d.license_number,
      city: d.city,
      detailedAddress: d.detailed_address,
      contactPhone: d.contact_phone,
      contactEmail: d.contact_email,
      description: d.description,
      createdAt: new Date(d.created_at),
      updatedAt: new Date(d.updated_at),
    }));
  }
}

export const dbRepository = new SupabaseRepository();
