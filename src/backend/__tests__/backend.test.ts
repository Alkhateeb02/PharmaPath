import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from '../services/auth.service';
import { OpportunityService } from '../services/opportunity.service';
import { ApplicationService } from '../services/application.service';
import { verifyToken } from '../security/jwt';
import { checkRateLimit, resetRateLimit } from '../security/rateLimiter';

describe('PharmaPath Backend Suite', () => {
  let authService: AuthService;
  let opportunityService: OpportunityService;
  let applicationService: ApplicationService;

  beforeEach(() => {
    authService = new AuthService();
    opportunityService = new OpportunityService();
    applicationService = new ApplicationService(opportunityService);
    resetRateLimit('test-rate-limit-ip');
  });

  describe('Security & Authentication', () => {
    it('enforces password complexity: rejects password without special character or number', async () => {
      await expect(
        authService.register({
          email: 'student@example.com',
          password: 'PasswordOnly',
          fullName: 'Test Student',
          accountType: 'student',
        })
      ).rejects.toThrow();
    });

    it('enforces password confirmation match when provided', async () => {
      await expect(
        authService.register({
          email: 'student@example.com',
          password: 'ValidPassword123!',
          confirmPassword: 'DifferentPassword123!',
          fullName: 'Test Student',
          accountType: 'student',
        })
      ).rejects.toThrow(/do not match/);
    });

    it('registers user, hashes password, and issues valid JWT in response', async () => {
      const res = await authService.register({
        email: 'student@example.com',
        password: 'ValidPassword123!',
        confirmPassword: 'ValidPassword123!',
        fullName: 'Test Student',
        accountType: 'student',
      });

      expect(res.user.email).toBe('student@example.com');
      expect(res.user.accountType).toBe('student');
      expect((res.user as any).passwordHash).toBeUndefined(); // Safe DTO

      const decoded = verifyToken(res.token);
      expect(decoded.userId).toBe(res.user.id);
      expect(decoded.role).toBe('student');
    });

    it('enforces login role check (rejects login if student attempts coordinator login)', async () => {
      await authService.register({
        email: 'student@example.com',
        password: 'ValidPassword123!',
        fullName: 'Test Student',
        accountType: 'student',
      });

      await expect(
        authService.login({
          email: 'student@example.com',
          password: 'ValidPassword123!',
          expectedRole: 'coordinator',
        })
      ).rejects.toThrow(/Please select the correct tab/);
    });

    it('enforces rate limiting on key attempts', () => {
      const ip = 'test-rate-limit-ip';
      // 5 attempts allowed
      for (let i = 0; i < 5; i++) {
        const res = checkRateLimit(ip, 5);
        expect(res.allowed).toBe(true);
      }
      // 6th attempt blocked
      const blocked = checkRateLimit(ip, 5);
      expect(blocked.allowed).toBe(false);
      expect(blocked.remaining).toBe(0);
    });
  });

  describe('Training Opportunity Business Rules', () => {
    it('validates start date must be >= today + 7 days', () => {
      const today = new Date().toISOString().split('T')[0];
      expect(() =>
        opportunityService.create('coord-1', 'pharm-1', {
          title: 'Community Training',
          sector: 'community',
          city: 'amman',
          detailedLocation: 'Medina St',
          availableSeats: 5,
          shiftType: 'morning',
          focusArea: 'counseling',
          scheduleAndHours: '08:30 - 14:30',
          startDate: today, // Invalid: today is not >= 7 days ahead
          endDate: '2026-12-01',
          programSummary: 'Comprehensive community pharmacy dispensing and counseling',
          requirements: ['Completed Pharmacology I'],
        })
      ).toThrow();
    });

    it('validates end date must be > start date + 2 months', () => {
      expect(() =>
        opportunityService.create('coord-1', 'pharm-1', {
          title: 'Community Training',
          sector: 'community',
          city: 'amman',
          detailedLocation: 'Medina St',
          availableSeats: 5,
          shiftType: 'morning',
          focusArea: 'counseling',
          scheduleAndHours: '08:30 - 14:30',
          startDate: '2027-01-01',
          endDate: '2027-01-20', // Invalid: only 20 days apart
          programSummary: 'Comprehensive community pharmacy dispensing and counseling',
          requirements: ['Completed Pharmacology I'],
        })
      ).toThrow();
    });

    it('creates opportunity with valid dates and single-language fallback', () => {
      const opp = opportunityService.create('coord-1', 'pharm-1', {
        title: 'Community Training',
        sector: 'community',
        city: 'amman',
        detailedLocation: 'Medina St',
        availableSeats: 3,
        shiftType: 'morning',
        focusArea: 'counseling',
        scheduleAndHours: '08:30 - 14:30',
        startDate: '2027-01-01',
        endDate: '2027-04-01', // 3 months apart
        programSummary: 'Comprehensive community pharmacy dispensing and counseling',
        requirements: ['Completed Pharmacology I'],
      });

      expect(opp.id).toBeDefined();
      expect(opp.titleEn).toBe('Community Training'); // Fallback applied
      expect(opp.availableSeats).toBe(3);
    });
  });

  describe('Application Workflow & Auto-Cancellation', () => {
    let opp1: any;
    let opp2: any;

    beforeEach(() => {
      opp1 = opportunityService.create('coord-1', 'pharm-1', {
        title: 'Opp 1',
        sector: 'community',
        city: 'amman',
        detailedLocation: 'Amman Center',
        availableSeats: 2,
        shiftType: 'morning',
        focusArea: 'counseling',
        scheduleAndHours: '09:00 - 15:00',
        startDate: '2027-01-01',
        endDate: '2027-04-01',
        programSummary: 'Dispensing and counseling',
        requirements: ['Requirements 1'],
      });

      opp2 = opportunityService.create('coord-2', 'pharm-2', {
        title: 'Opp 2',
        sector: 'hospital',
        city: 'irbid',
        detailedLocation: 'Irbid Hospital',
        availableSeats: 1,
        shiftType: 'evening',
        focusArea: 'clinical',
        scheduleAndHours: '15:00 - 21:00',
        startDate: '2027-01-01',
        endDate: '2027-04-01',
        programSummary: 'Clinical rounds in hospital',
        requirements: ['Requirements 2'],
      });
    });

    it('allows student to apply to multiple opportunities concurrently in pending state', async () => {
      const app1 = await applicationService.apply('student-1', {
        opportunityId: opp1.id,
        studentUniversity: 'University of Jordan',
        studentAcademicYear: '4th Year',
        studentPhone: '0791234567',
        studentNote: 'Interested in patient care',
      });

      const app2 = await applicationService.apply('student-1', {
        opportunityId: opp2.id,
        studentUniversity: 'University of Jordan',
        studentAcademicYear: '4th Year',
        studentPhone: '0791234567',
        studentNote: 'Interested in clinical rounds',
      });

      expect(app1.status).toBe('pending');
      expect(app2.status).toBe('pending');
    });

    it('automatically cancels other pending applications when one is accepted and decrements seats', async () => {
      const app1 = await applicationService.apply('student-1', {
        opportunityId: opp1.id,
        studentUniversity: 'University of Jordan',
        studentAcademicYear: '4th Year',
        studentPhone: '0791234567',
        studentNote: 'Interested in patient care',
      });

      const app2 = await applicationService.apply('student-1', {
        opportunityId: opp2.id,
        studentUniversity: 'University of Jordan',
        studentAcademicYear: '4th Year',
        studentPhone: '0791234567',
        studentNote: 'Interested in clinical rounds',
      });

      // Coordinator accepts app1
      const decided = await applicationService.decide(app1.id, 'coord-1', {
        decision: 'accepted',
        decisionNote: 'Welcome aboard',
      });

      expect(decided.status).toBe('accepted');
      expect((await opportunityService.getById(opp1.id))?.availableSeats).toBe(1); // 2 -> 1

      // Verify app2 was automatically canceled
      const studentApps = await applicationService.listByStudent('student-1');
      const foundApp2 = studentApps.find((a) => a.id === app2.id);
      expect(foundApp2?.status).toBe('canceled');
    });

    it('allows withdrawal only on pending applications', async () => {
      const app1 = await applicationService.apply('student-1', {
        opportunityId: opp1.id,
        studentUniversity: 'University of Jordan',
        studentAcademicYear: '4th Year',
        studentPhone: '0791234567',
        studentNote: 'Interested in patient care',
      });

      const withdrawn = await applicationService.withdraw(app1.id, 'student-1');
      expect(withdrawn.status).toBe('withdrawn');

      // Cannot withdraw again
      await expect(applicationService.withdraw(app1.id, 'student-1')).rejects.toThrow(
        /Only pending applications/
      );
    });
  });
});
