import {
  CreateApplicationInput,
  DecideApplicationInput,
  CreateApplicationSchema,
  DecideApplicationSchema,
} from '../validators/application.validators';
import { OpportunityService } from './opportunity.service';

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

  constructor(
    private opportunityService: OpportunityService,
    initialData: ApplicationEntity[] = []
  ) {
    initialData.forEach((app) => this.applications.set(app.id, app));
  }

  apply(studentId: string, rawInput: unknown): ApplicationEntity {
    const input: CreateApplicationInput = CreateApplicationSchema.parse(rawInput);

    const opportunity = this.opportunityService.getById(input.opportunityId);
    if (!opportunity) {
      throw new Error('Training opportunity not found');
    }
    if (opportunity.availableSeats <= 0) {
      throw new Error('This opportunity has no available seats');
    }

    // Check for existing active application (pending or accepted)
    const existing = Array.from(this.applications.values()).find(
      (app) =>
        app.studentId === studentId &&
        app.opportunityId === input.opportunityId &&
        (app.status === 'pending' || app.status === 'accepted')
    );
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

    this.applications.set(id, application);
    return application;
  }

  decide(
    applicationId: string,
    coordinatorId: string,
    rawInput: unknown
  ): ApplicationEntity {
    const input: DecideApplicationInput = DecideApplicationSchema.parse(rawInput);

    const app = this.applications.get(applicationId);
    if (!app) throw new Error('Application not found');
    if (app.status !== 'pending') {
      throw new Error(`Cannot decide on an application with status: ${app.status}`);
    }

    const opportunity = this.opportunityService.getById(app.opportunityId);
    if (!opportunity) throw new Error('Opportunity not found');
    if (opportunity.coordinatorId !== coordinatorId) {
      throw new Error('Unauthorized: You do not own this opportunity');
    }

    const now = new Date();

    if (input.decision === 'accepted') {
      // 1. Decrement seat atomically
      this.opportunityService.decrementSeats(opportunity.id);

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

    return app;
  }

  withdraw(applicationId: string, studentId: string): ApplicationEntity {
    const app = this.applications.get(applicationId);
    if (!app) throw new Error('Application not found');
    if (app.studentId !== studentId) {
      throw new Error('Unauthorized: You do not own this application');
    }

    // Student can only withdraw while pending
    if (app.status !== 'pending') {
      throw new Error('Only pending applications can be withdrawn');
    }

    app.status = 'withdrawn';
    app.updatedAt = new Date();
    this.applications.set(app.id, app);
    return app;
  }

  listByStudent(studentId: string): ApplicationEntity[] {
    return Array.from(this.applications.values()).filter(
      (app) => app.studentId === studentId
    );
  }

  listByOpportunity(opportunityId: string): ApplicationEntity[] {
    return Array.from(this.applications.values()).filter(
      (app) => app.opportunityId === opportunityId
    );
  }
}
