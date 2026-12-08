import {
  CreateApplicationInput,
  DecideApplicationInput,
  CreateApplicationSchema,
  DecideApplicationSchema,
} from '../validators/application.validators';
import { OpportunityService } from './opportunity.service';
import { dbRepository } from '../db/repository';
import { isDatabaseConfigured } from '../db/client';
import * as pgDb from '../db/postgresql';

export interface ApplicationEntity {
  id: string;
  opportunityId: string;
  studentId: string;
  preferredShift?: 'morning' | 'evening' | 'flexible';
  studentUniversity: string;
  studentAcademicYear: string;
  studentPhone: string;
  studentNote: string;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn' | 'canceled';
  decisionNote?: string | null;
  decidedBy?: string | null;
  appliedAt: Date;
  decidedAt?: Date | null;
  updatedAt: Date;
}

export class ApplicationService {
  private applications: Map<string, ApplicationEntity> = new Map();
  private useDb: boolean;

  constructor(
    private opportunityService: OpportunityService,
    initialData: ApplicationEntity[] = []
  ) {
    this.useDb = isDatabaseConfigured();

    if (!this.useDb && initialData) {
      initialData.forEach((app) => this.applications.set(app.id, app));
    }
  }

  async apply(studentId: string, rawInput: unknown): Promise<ApplicationEntity> {
    const input: CreateApplicationInput = CreateApplicationSchema.parse(rawInput);

    const opportunity = await this.opportunityService.getById(input.opportunityId);
    if (!opportunity) {
      throw new Error('Training opportunity not found');
    }
    if (opportunity.availableSeats <= 0) {
      throw new Error('This opportunity has no available seats');
    }

    // Check for existing active application (pending or accepted)
    let existing = null;
    if (this.useDb) {
      // Check in database for existing application
      const queryResult = await pgDb.query(`
        SELECT * FROM applications
        WHERE student_id = $1 AND opportunity_id = $2 AND status IN ('pending', 'accepted')
      `, [studentId, input.opportunityId]);
      existing = queryResult.rows[0] ? {
        id: queryResult.rows[0].id,
        studentId: queryResult.rows[0].student_id,
        opportunityId: queryResult.rows[0].opportunity_id,
        status: queryResult.rows[0].status,
      } : null;
    } else {
      existing = Array.from(this.applications.values()).find(
        (app) =>
          app.studentId === studentId &&
          app.opportunityId === input.opportunityId &&
          (app.status === 'pending' || app.status === 'accepted')
      );
    }
    if (existing) {
      throw new Error(
        `You already have an active application with status: ${existing.status}`
      );
    }

    const now = new Date();
    const id = crypto.randomUUID();

    const application: ApplicationEntity = {
      id,
      opportunityId: input.opportunityId,
      studentId,
      preferredShift: input.preferredShift || opportunity.shiftType,
      studentUniversity: input.studentUniversity,
      studentAcademicYear: input.studentAcademicYear,
      studentPhone: input.studentPhone,
      studentNote: input.studentNote,
      status: 'pending',
      decisionNote: null,
      decidedBy: null,
      appliedAt: now,
      decidedAt: null,
      updatedAt: now,
    };

    if (this.useDb) {
      await pgDb.createApplication(application);
    } else {
      this.applications.set(id, application);
    }

    return application;
  }

  async decide(
    applicationId: string,
    coordinatorId: string,
    rawInput: unknown
  ): Promise<ApplicationEntity> {
    const input: DecideApplicationInput = DecideApplicationSchema.parse(rawInput);

    const app = this.useDb
      ? await pgDb.getApplication(applicationId)
      : this.applications.get(applicationId);
    if (!app) throw new Error('Application not found');
    if (app.status !== 'pending') {
      throw new Error(`Cannot decide on an application with status: ${app.status}`);
    }

    const opportunity = await this.opportunityService.getById(app.opportunityId);
    if (!opportunity) throw new Error('Opportunity not found');
    if (opportunity.coordinatorId !== coordinatorId) {
      throw new Error('Unauthorized: You do not own this opportunity');
    }

    const now = new Date();

    if (input.decision === 'accepted') {
      // 1. Decrement seat atomically
      await this.opportunityService.decrementSeats(opportunity.id);

      // 2. Mark this application accepted
      app.status = 'accepted';
      app.decisionNote = input.decisionNote || null;
      app.decidedBy = coordinatorId;
      app.decidedAt = now;
      app.updatedAt = now;
      this.applications.set(app.id, app);

      // 3. Auto-cancel ALL other pending applications by this student
      for (const otherApp of this.applications.values()) {
        if (
          otherApp.studentId === app.studentId &&
          otherApp.id !== app.id &&
          otherApp.status === 'pending'
        ) {
          otherApp.status = 'canceled';
          otherApp.decisionNote = 'Auto-canceled upon acceptance into another training program';
          otherApp.decidedAt = now;
          otherApp.updatedAt = now;
          this.applications.set(otherApp.id, otherApp);
        }
      }
    } else {
      // Rejected
      app.status = 'rejected';
      app.decisionNote = input.decisionNote || null;
      app.decidedBy = coordinatorId;
      app.decidedAt = now;
      app.updatedAt = now;
      this.applications.set(app.id, app);
    }

    if (this.useDb) {
      await pgDb.updateApplication(applicationId, app.status, app);
    }

    return app;
  }

  async withdraw(applicationId: string, studentId: string): Promise<ApplicationEntity> {
    const app = this.useDb
      ? await pgDb.getApplication(applicationId)
      : this.applications.get(applicationId);
    if (!app) throw new Error('Application not found');
    if (app.studentId !== studentId) {
      throw new Error('Unauthorized: You do not own this application');
    }

    if (app.status !== 'pending') {
      throw new Error('Only pending applications can be withdrawn');
    }

    app.status = 'withdrawn';
    app.updatedAt = new Date();
    this.applications.set(app.id, app);

    if (this.useDb) {
      await pgDb.updateApplication(applicationId, 'withdrawn', app);
    }

    return app;
  }

  async listByStudent(studentId: string): Promise<ApplicationEntity[]> {
    if (this.useDb) {
      return await pgDb.listApplicationsByStudent(studentId);
    }
    return Array.from(this.applications.values()).filter(
      (app) => app.studentId === studentId
    );
  }

  listByOpportunity(opportunityId: string): ApplicationEntity[] {
    return Array.from(this.applications.values()).filter(
      (app) => app.opportunityId === opportunityId
    );
  }

  /**
   * List all applications for a coordinator's pharmacy
   * Gets applications for opportunities owned by the coordinator
   */
  async listByCoordinator(coordinatorId: string, filters?: { status?: 'pending' | 'accepted' | 'rejected' | 'withdrawn' | 'canceled' }): Promise<ApplicationEntity[]> {
    if (this.useDb) {
      return await pgDb.listApplicationsByCoordinator(coordinatorId, filters);
    }
    // First, get all opportunities owned by this coordinator
    const coordinatorOpportunities = await this.opportunityService.listByCoordinator(coordinatorId);
    const opportunityIds = coordinatorOpportunities.map(o => o.id);

    // Filter applications by those opportunities
    return Array.from(this.applications.values()).filter((app) => {
      if (!opportunityIds.includes(app.opportunityId)) return false;
      if (filters?.status && app.status !== filters.status) return false;
      return true;
    });
  }
}