import { Pool } from 'pg';
import { UserEntity, PharmacyDetailsEntity } from '../services/auth.service';
import { OpportunityEntity } from '../services/opportunity.service';
import { ApplicationEntity } from '../services/application.service';

const databaseUrl = process.env.DATABASE_URL || '';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    if (!databaseUrl) {
      throw new Error('DATABASE_URL is not configured');
    }
    pool = new Pool({
      connectionString: databaseUrl,
    });
  }
  return pool;
}

// Users
export async function findUserByEmail(email: string): Promise<UserEntity | null> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT * FROM users WHERE email = LOWER($1)`,
    [email]
  );

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    fullName: row.full_name,
    accountType: row.account_type,
    city: row.city || undefined,
    preferredSector: row.preferred_sector || undefined,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export async function getUserById(id: string): Promise<UserEntity | null> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT * FROM users WHERE id = $1`,
    [id]
  );

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    fullName: row.full_name,
    accountType: row.account_type,
    city: row.city || undefined,
    preferredSector: row.preferred_sector || undefined,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export async function createUser(user: UserEntity): Promise<void> {
  const pgPool = getPool();
  await pgPool.query(
    `INSERT INTO users (id, email, password_hash, full_name, account_type, city, preferred_sector, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      user.id,
      user.email,
      user.passwordHash,
      user.fullName,
      user.accountType,
      user.city || null,
      user.preferredSector || null,
      user.createdAt.toISOString(),
      user.updatedAt.toISOString(),
    ]
  );
}

export async function updateUser(id: string, userUpdates: Partial<UserEntity>): Promise<void> {
  const pgPool = getPool();
  const { fullName, city, preferredSector } = userUpdates;

  await pgPool.query(
    `UPDATE users SET full_name = COALESCE($1, full_name), city = COALESCE($2, city),
     preferred_sector = COALESCE($3, preferred_sector), updated_at = NOW() WHERE id = $4`,
    [fullName, city, preferredSector, id]
  );
}

export async function updateUserPassword(id: string, passwordHash: string): Promise<void> {
  const pgPool = getPool();
  await pgPool.query(
    `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
    [passwordHash, id]
  );
}

// Pharmacy Details
export async function findPharmacyByCoordinatorId(coordinatorId: string): Promise<PharmacyDetailsEntity | null> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT * FROM pharmacy_details WHERE coordinator_id = $1`,
    [coordinatorId]
  );

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    id: row.id,
    coordinatorId: row.coordinator_id,
    pharmacyName: row.pharmacy_name,
    licenseNumber: row.license_number,
    city: row.city,
    detailedAddress: row.detailed_address,
    contactPhone: row.contact_phone,
    contactEmail: row.contact_email,
    description: row.description,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export async function createPharmacy(pharmacy: PharmacyDetailsEntity): Promise<void> {
  const pgPool = getPool();
  await pgPool.query(
    `INSERT INTO pharmacy_details (id, coordinator_id, pharmacy_name, license_number, city, detailed_address,
     contact_phone, contact_email, description, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      pharmacy.id,
      pharmacy.coordinatorId,
      pharmacy.pharmacyName,
      pharmacy.licenseNumber,
      pharmacy.city,
      pharmacy.detailedAddress,
      pharmacy.contactPhone,
      pharmacy.contactEmail,
      pharmacy.description,
      pharmacy.createdAt.toISOString(),
      pharmacy.updatedAt.toISOString(),
    ]
  );
}

export async function updatePharmacy(coordinatorId: string, pharmacyUpdates: Partial<PharmacyDetailsEntity>): Promise<void> {
  const pgPool = getPool();
  const { pharmacyName, licenseNumber, city, detailedAddress, contactPhone, description } = pharmacyUpdates;

  await pgPool.query(
    `UPDATE pharmacy_details SET pharmacy_name = COALESCE($1, pharmacy_name),
     license_number = COALESCE($2, license_number), city = COALESCE($3, city),
     detailed_address = COALESCE($4, detailed_address), contact_phone = COALESCE($5, contact_phone),
     description = COALESCE($6, description), updated_at = NOW() WHERE coordinator_id = $7`,
    [pharmacyName, licenseNumber, city, detailedAddress, contactPhone, description, coordinatorId]
  );
}

export async function listPharmacies(): Promise<PharmacyDetailsEntity[]> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT * FROM pharmacy_details ORDER BY pharmacy_name ASC`
  );

  return result.rows.map((row: any) => ({
    id: row.id,
    coordinatorId: row.coordinator_id,
    pharmacyName: row.pharmacy_name,
    licenseNumber: row.license_number,
    city: row.city,
    detailedAddress: row.detailed_address,
    contactPhone: row.contact_phone,
    contactEmail: row.contact_email,
    description: row.description,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }));
}

// Opportunities
export async function createOpportunity(opportunity: OpportunityEntity): Promise<void> {
  const pgPool = getPool();
  await pgPool.query(
    `INSERT INTO training_opportunities
     (id, slug, coordinator_id, pharmacy_id, title_ar, title_en, sector, city, detailed_location_ar,
      detailed_location_en, available_seats, total_seats, shift_type, focus_area, schedule_and_hours_ar,
      schedule_and_hours_en, start_date, end_date, program_summary_ar, program_summary_en,
      requirements_ar, requirements_en, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
      $21, $22, 'active', NOW(), NOW())`,
    [
      opportunity.id,
      opportunity.slug || null,
      opportunity.coordinatorId,
      opportunity.pharmacyId,
      opportunity.title,
      opportunity.titleEn || null,
      opportunity.sector,
      opportunity.city,
      opportunity.detailedLocation,
      opportunity.detailedLocationEn || null,
      opportunity.availableSeats,
      opportunity.totalSeats,
      opportunity.shiftType,
      opportunity.focusArea,
      opportunity.scheduleAndHours,
      opportunity.scheduleAndHoursEn || null,
      opportunity.startDate,
      opportunity.endDate,
      opportunity.programSummary,
      opportunity.programSummaryEn || null,
      opportunity.requirements,
      opportunity.requirementsEn || [],
    ]
  );
}

export async function listActiveOpportunities(): Promise<OpportunityEntity[]> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT * FROM training_opportunities WHERE status = 'active' ORDER BY created_at DESC`
  );

  return result.rows.map((row: any) => ({
    id: row.id,
    slug: row.slug,
    coordinatorId: row.coordinator_id,
    pharmacyId: row.pharmacy_id,
    title: row.title_ar,
    titleEn: row.title_en || row.title_ar,
    sector: row.sector,
    city: row.city,
    detailedLocation: row.detailed_location_ar,
    detailedLocationEn: row.detailed_location_en || row.detailed_location_ar,
    availableSeats: row.available_seats,
    totalSeats: row.total_seats,
    shiftType: row.shift_type,
    focusArea: row.focus_area,
    scheduleAndHours: row.schedule_and_hours_ar,
    scheduleAndHoursEn: row.schedule_and_hours_en || row.schedule_and_hours_ar,
    startDate: row.start_date,
    endDate: row.end_date,
    programSummary: row.program_summary_ar,
    programSummaryEn: row.program_summary_en || row.program_summary_ar,
    requirements: row.requirements_ar || [],
    requirementsEn: row.requirements_en || [],
    status: row.status,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }));
}

export async function getOpportunityById(id: string): Promise<OpportunityEntity | null> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT * FROM training_opportunities WHERE id = $1 AND status != 'deleted'`,
    [id]
  );

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    id: row.id,
    slug: row.slug,
    coordinatorId: row.coordinator_id,
    pharmacyId: row.pharmacy_id,
    title: row.title_ar,
    titleEn: row.title_en || row.title_ar,
    sector: row.sector,
    city: row.city,
    detailedLocation: row.detailed_location_ar,
    detailedLocationEn: row.detailed_location_en || row.detailed_location_ar,
    availableSeats: row.available_seats,
    totalSeats: row.total_seats,
    shiftType: row.shift_type,
    focusArea: row.focus_area,
    scheduleAndHours: row.schedule_and_hours_ar,
    scheduleAndHoursEn: row.schedule_and_hours_en || row.schedule_and_hours_ar,
    startDate: row.start_date,
    endDate: row.end_date,
    programSummary: row.program_summary_ar,
    programSummaryEn: row.program_summary_en || row.program_summary_ar,
    requirements: row.requirements_ar || [],
    requirementsEn: row.requirements_en || [],
    status: row.status,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export async function updateOpportunity(id: string, oppUpdates: Partial<OpportunityEntity>): Promise<OpportunityEntity> {
  const pgPool = getPool();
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
  dbUpdates.updated_at = 'NOW()';

  const setClause = Object.keys(dbUpdates).map((key, idx) => `${key} = $${idx + 1}`).join(', ');
  const values = [...Object.values(dbUpdates), id];

  const result = await pgPool.query(
    `UPDATE training_opportunities SET ${setClause} WHERE id = $${values.length} RETURNING *`,
    values
  );

  const row = result.rows[0];
  return {
    id: row.id,
    slug: row.slug,
    coordinatorId: row.coordinator_id,
    pharmacyId: row.pharmacy_id,
    title: row.title_ar,
    titleEn: row.title_en || row.title_ar,
    sector: row.sector,
    city: row.city,
    detailedLocation: row.detailed_location_ar,
    detailedLocationEn: row.detailed_location_en || row.detailed_location_ar,
    availableSeats: row.available_seats,
    totalSeats: row.total_seats,
    shiftType: row.shift_type,
    focusArea: row.focus_area,
    scheduleAndHours: row.schedule_and_hours_ar,
    scheduleAndHoursEn: row.schedule_and_hours_en || row.schedule_and_hours_ar,
    startDate: row.start_date,
    endDate: row.end_date,
    programSummary: row.program_summary_ar,
    programSummaryEn: row.program_summary_en || row.program_summary_ar,
    requirements: row.requirements_ar || [],
    requirementsEn: row.requirements_en || [],
    status: row.status,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  };
}

export async function softDeleteOpportunity(id: string, coordinatorId: string): Promise<void> {
  const pgPool = getPool();
  await pgPool.query(
    `UPDATE training_opportunities SET status = 'deleted', updated_at = NOW() WHERE id = $1 AND coordinator_id = $2`,
    [id, coordinatorId]
  );
}

// Applications
export async function createApplication(application: ApplicationEntity): Promise<void> {
  const pgPool = getPool();
  await pgPool.query(
    `INSERT INTO applications (id, opportunity_id, student_id, preferred_shift, student_university,
     student_academic_year, student_phone, student_note, status, decision_note, decided_by,
     applied_at, decided_at, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), NOW())`,
    [
      application.id,
      application.opportunityId,
      application.studentId,
      application.preferredShift,
      application.studentUniversity,
      application.studentAcademicYear,
      application.studentPhone,
      application.studentNote,
      application.status,
      application.decisionNote,
      application.decidedBy,
      application.appliedAt.toISOString(),
      application.decidedAt?.toISOString() || null,
    ]
  );
}

export async function getApplication(id: string): Promise<ApplicationEntity | null> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT * FROM applications WHERE id = $1`,
    [id]
  );

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    id: row.id,
    opportunityId: row.opportunity_id,
    studentId: row.student_id,
    preferredShift: row.preferred_shift,
    studentUniversity: row.student_university,
    studentAcademicYear: row.student_academic_year,
    studentPhone: row.student_phone,
    studentNote: row.student_note,
    status: row.status,
    decisionNote: row.decision_note,
    decidedBy: row.decided_by,
    appliedAt: new Date(row.applied_at),
    decidedAt: row.decided_at ? new Date(row.decided_at) : null,
    updatedAt: new Date(row.updated_at),
  };
}

export async function updateApplication(id: string, status: string, updates: any = {}): Promise<ApplicationEntity> {
  const pgPool = getPool();
  const { decisionNote, decidedBy, decidedAt } = updates;

  const result = await pgPool.query(
    `UPDATE applications SET status = $1, decision_note = $2, decided_by = $3,
     decided_at = $4, updated_at = NOW() WHERE id = $5 RETURNING *`,
    [status, decisionNote, decidedBy, decidedAt?.toISOString() || null, id]
  );

  if (result.rows.length === 0) {
    throw new Error('Application not found or database error');
  }

  const row = result.rows[0];
  return {
    id: row.id,
    opportunityId: row.opportunity_id,
    studentId: row.student_id,
    preferredShift: row.preferred_shift,
    studentUniversity: row.student_university,
    studentAcademicYear: row.student_academic_year,
    studentPhone: row.student_phone,
    studentNote: row.student_note,
    status: row.status,
    decisionNote: row.decision_note,
    decidedBy: row.decided_by,
    appliedAt: new Date(row.applied_at),
    decidedAt: row.decided_at ? new Date(row.decided_at) : null,
    updatedAt: new Date(row.updated_at),
  };
}

export async function deleteApplication(id: string, studentId: string): Promise<void> {
  const pgPool = getPool();
  await pgPool.query(
    `DELETE FROM applications WHERE id = $1 AND student_id = $2`,
    [id, studentId]
  );
}

export async function listApplicationsByStudent(studentId: string): Promise<ApplicationEntity[]> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT * FROM applications WHERE student_id = $1 ORDER BY applied_at DESC`,
    [studentId]
  );

  return result.rows.map((row: any) => ({
    id: row.id,
    opportunityId: row.opportunity_id,
    studentId: row.student_id,
    preferredShift: row.preferred_shift,
    studentUniversity: row.student_university,
    studentAcademicYear: row.student_academic_year,
    studentPhone: row.student_phone,
    studentNote: row.student_note,
    status: row.status,
    decisionNote: row.decision_note,
    decidedBy: row.decided_by,
    appliedAt: new Date(row.applied_at),
    decidedAt: row.decided_at ? new Date(row.decided_at) : null,
    updatedAt: new Date(row.updated_at),
  }));
}

export async function acceptApplicationRPC(
  applicationId: string,
  coordinatorId: string,
  decisionNote?: string
): Promise<any> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT * FROM accept_application($1, $2, $3)`,
    [applicationId, coordinatorId, decisionNote || null]
  );
  return result.rows[0];
}

// Search opportunities with filters
export interface SearchOpportunityFilters {
  sector?: string;
  city?: string;
  shiftType?: string;
  focusArea?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
  query?: string;
}

export async function searchOpportunitysWithFilters(
  filters: SearchOpportunityFilters
): Promise<{ items: OpportunityEntity[]; total: number }> {
  const pgPool = getPool();
  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const offset = (page - 1) * limit;

  let whereClause = `WHERE status = 'active'`;
  const queryParams: any[] = [];
  let paramIndex = 1;

  if (filters.sector) {
    queryParams.push(filters.sector);
    whereClause += ` AND sector = $${paramIndex++}`;
  }
  if (filters.city) {
    queryParams.push(filters.city);
    whereClause += ` AND city = $${paramIndex++}`;
  }
  if (filters.shiftType) {
    queryParams.push(filters.shiftType);
    whereClause += ` AND shift_type = $${paramIndex++}`;
  }
  if (filters.focusArea) {
    queryParams.push(filters.focusArea);
    whereClause += ` AND focus_area = $${paramIndex++}`;
  }
  if (filters.dateFrom) {
    queryParams.push(filters.dateFrom);
    whereClause += ` AND start_date >= $${paramIndex++}`;
  }
  if (filters.dateTo) {
    queryParams.push(filters.dateTo);
    whereClause += ` AND end_date <= $${paramIndex++}`;
  }

  // Search in title, location, summary
  if (filters.query && filters.query.trim()) {
    const searchTerm = `%${filters.query.toLowerCase().trim()}%`;
    whereClause += ` AND (
      LOWER(title_ar) LIKE LOWER(${paramIndex}) OR
      LOWER(title_en) LIKE LOWER(${paramIndex}) OR
      LOWER(detailed_location_ar) LIKE LOWER(${paramIndex}) OR
      LOWER(detailed_location_en) LIKE LOWER(${paramIndex}) OR
      LOWER(program_summary_ar) LIKE LOWER(${paramIndex}) OR
      LOWER(program_summary_en) LIKE LOWER(${paramIndex})
    )`;
    paramIndex++;
  }

  // Get total count
  const countResult = await pgPool.query(
    `SELECT COUNT(*) FROM training_opportunities ${whereClause}`,
    queryParams
  );
  const total = parseInt(countResult.rows[0].count, 10);

  // Get paginated results
  queryParams.push(limit);
  whereClause += ` ORDER BY created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex}`;
  queryParams.push(offset);

  const result = await pgPool.query(
    `SELECT * FROM training_opportunities ${whereClause}`,
    queryParams
  );

  return {
    items: result.rows.map((row: any) => ({
      id: row.id,
      slug: row.slug,
      coordinatorId: row.coordinator_id,
      pharmacyId: row.pharmacy_id,
      title: row.title_ar,
      titleEn: row.title_en || row.title_ar,
      sector: row.sector,
      city: row.city,
      detailedLocation: row.detailed_location_ar,
      detailedLocationEn: row.detailed_location_en || row.detailed_location_ar,
      availableSeats: row.available_seats,
      totalSeats: row.total_seats,
      shiftType: row.shift_type,
      focusArea: row.focus_area,
      scheduleAndHours: row.schedule_and_hours_ar,
      scheduleAndHoursEn: row.schedule_and_hours_en || row.schedule_and_hours_ar,
      startDate: row.start_date,
      endDate: row.end_date,
      programSummary: row.program_summary_ar,
      programSummaryEn: row.program_summary_en || row.program_summary_ar,
      requirements: row.requirements_ar || [],
      requirementsEn: row.requirements_en || [],
      status: row.status,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    })),
    total,
  };
}

// List opportunities by coordinator
export async function listOpportunitiesByCoordinator(
  coordinatorId: string,
  filters?: { status?: 'active' | 'archived' | 'deleted' }
): Promise<OpportunityEntity[]> {
  const pgPool = getPool();
  let whereClause = `WHERE coordinator_id = $1`;
  const queryParams: any[] = [coordinatorId];

  if (filters?.status) {
    whereClause += ` AND status = $${queryParams.length + 1}`;
    queryParams.push(filters.status);
  } else {
    whereClause += ` AND status != 'deleted'`;
  }

  const result = await pgPool.query(
    `SELECT * FROM training_opportunities ${whereClause} ORDER BY created_at DESC`,
    queryParams
  );

  return result.rows.map((row: any) => ({
    id: row.id,
    slug: row.slug,
    coordinatorId: row.coordinator_id,
    pharmacyId: row.pharmacy_id,
    title: row.title_ar,
    titleEn: row.title_en || row.title_ar,
    sector: row.sector,
    city: row.city,
    detailedLocation: row.detailed_location_ar,
    detailedLocationEn: row.detailed_location_en || row.detailed_location_ar,
    availableSeats: row.available_seats,
    totalSeats: row.total_seats,
    shiftType: row.shift_type,
    focusArea: row.focus_area,
    scheduleAndHours: row.schedule_and_hours_ar,
    scheduleAndHoursEn: row.schedule_and_hours_en || row.schedule_and_hours_ar,
    startDate: row.start_date,
    endDate: row.end_date,
    programSummary: row.program_summary_ar,
    programSummaryEn: row.program_summary_en || row.program_summary_ar,
    requirements: row.requirements_ar || [],
    requirementsEn: row.requirements_en || [],
    status: row.status,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }));
}

// List applications by coordinator for their opportunities
export async function listApplicationsByCoordinator(coordinatorId: string, filters?: { status?: string }): Promise<ApplicationEntity[]> {
  const pgPool = getPool();
  let whereClause = `WHERE o.coordinator_id = $1`;
  const queryParams: any[] = [coordinatorId];

  if (filters?.status) {
    whereClause += ` AND a.status = $${queryParams.length + 1}`;
    queryParams.push(filters.status);
  }

  const result = await pgPool.query(
    `SELECT a.* FROM applications a
     JOIN training_opportunities o ON a.opportunity_id = o.id
     ${whereClause}
     ORDER BY a.applied_at DESC`,
    queryParams
  );

  return result.rows.map((row: any) => ({
    id: row.id,
    opportunityId: row.opportunity_id,
    studentId: row.student_id,
    preferredShift: row.preferred_shift,
    studentUniversity: row.student_university,
    studentAcademicYear: row.student_academic_year,
    studentPhone: row.student_phone,
    studentNote: row.student_note,
    status: row.status,
    decisionNote: row.decision_note,
    decidedBy: row.decided_by,
    appliedAt: new Date(row.applied_at),
    decidedAt: row.decided_at ? new Date(row.decided_at) : null,
    updatedAt: new Date(row.updated_at),
  }));
}

// Get opportunity with pharmacy name for applications
export async function getOpportunityWithPharmacy(opportunityId: string): Promise<OpportunityEntity & { pharmacy_name: string; pharmacy_city: string; pharmacy_phone?: string; pharmacy_email?: string } | null> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT o.*, p.pharmacy_name as pharmacy_name, p.city as pharmacy_city, p.contact_phone as pharmacy_phone, p.contact_email as pharmacy_email
     FROM training_opportunities o
     JOIN pharmacy_details p ON o.pharmacy_id = p.id
     WHERE o.id = $1 AND o.status != 'deleted'`,
    [opportunityId]
  );

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    id: row.id,
    slug: row.slug,
    coordinatorId: row.coordinator_id,
    pharmacyId: row.pharmacy_id,
    title: row.title_ar,
    titleEn: row.title_en || row.title_ar,
    sector: row.sector,
    city: row.city,
    detailedLocation: row.detailed_location_ar,
    detailedLocationEn: row.detailed_location_en || row.detailed_location_ar,
    availableSeats: row.available_seats,
    totalSeats: row.total_seats,
    shiftType: row.shift_type,
    focusArea: row.focus_area,
    scheduleAndHours: row.schedule_and_hours_ar,
    scheduleAndHoursEn: row.schedule_and_hours_en || row.schedule_and_hours_ar,
    startDate: row.start_date,
    endDate: row.end_date,
    programSummary: row.program_summary_ar,
    programSummaryEn: row.program_summary_en || row.program_summary_ar,
    requirements: row.requirements_ar || [],
    requirementsEn: row.requirements_en || [],
    status: row.status,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    pharmacy_name: row.pharmacy_name,
    pharmacy_city: row.pharmacy_city,
    pharmacy_phone: row.pharmacy_phone || '',
    pharmacy_email: row.pharmacy_email || '',
  };
}

// Coordinator lookups
export async function getCoordinatorIdByOpportunity(opportunityId: string): Promise<string | null> {
  const pgPool = getPool();
  const result = await pgPool.query(
    `SELECT coordinator_id FROM training_opportunities WHERE id = $1`,
    [opportunityId]
  );
  return result.rows.length > 0 ? result.rows[0].coordinator_id : null;
}

// Generic query function for raw SQL (for complex queries not covered by other functions)
export async function query(text: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
  const pgPool = getPool();
  const result = await pgPool.query(text, params);
  return {
    rows: result.rows,
    rowCount: result.rowCount ?? 0,
  };
}