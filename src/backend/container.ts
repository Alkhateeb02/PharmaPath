import { AuthService } from './services/auth.service';
import { OpportunityService } from './services/opportunity.service';
import { ApplicationService } from './services/application.service';
import { PharmacyService } from './services/pharmacy.service';

// Seed demo users for development
const initialUsers = [
  {
    id: 'student-demo-id',
    email: 'student@pharmapath.edu',
    passwordHash: '$2a$12$6KkZ3y6oG2J4B3gYkX0xOeiVvQ.W3eNf.8J/wW3b8V7r/mXg4Zt1a', // DemoPass123!
    fullName: 'Laila Al-Husseini',
    accountType: 'student' as const,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  },
  {
    id: 'coord-demo-id',
    email: 'coord@pharmapath.edu',
    passwordHash: '$2a$12$6KkZ3y6oG2J4B3gYkX0xOeiVvQ.W3eNf.8J/wW3b8V7r/mXg4Zt1a', // DemoPass123!
    fullName: 'Dr. Tariq Mansour',
    accountType: 'coordinator' as const,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  },
];

const initialPharmacies = [
  {
    id: 'pharmacy-demo-id',
    coordinatorId: 'coord-demo-id',
    pharmacyName: 'Al-Amal Clinical Pharmacy',
    licenseNumber: 'JFDA-PH-2024-889',
    city: 'amman',
    detailedAddress: 'Amman — Medina St. Bldg 44',
    contactPhone: '+962 7 9123 4567',
    contactEmail: 'coord@pharmapath.edu',
    description: 'Premier accredited community training pharmacy in West Amman.',
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  },
];

// Singletons preserved in global scope for Next.js hot-reloading dev environment
const globalForBackend = global as unknown as {
  authService?: AuthService;
  opportunityService?: OpportunityService;
  applicationService?: ApplicationService;
  pharmacyService?: PharmacyService;
};

export const authService =
  globalForBackend.authService || new AuthService(initialUsers, initialPharmacies);

export const opportunityService =
  globalForBackend.opportunityService || new OpportunityService();

export const applicationService =
  globalForBackend.applicationService || new ApplicationService(opportunityService);

export const pharmacyService =
  globalForBackend.pharmacyService || new PharmacyService(initialPharmacies);

if (process.env.NODE_ENV !== 'production') {
  globalForBackend.authService = authService;
  globalForBackend.opportunityService = opportunityService;
  globalForBackend.applicationService = applicationService;
  globalForBackend.pharmacyService = pharmacyService;
}
