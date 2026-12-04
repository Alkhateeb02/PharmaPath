-- =============================================================================
-- PharmaPath Seed Data Script
-- This script seeds demo data for development/testing
-- Run: docker exec pharmapath-db psql -U postgres -d Ppath-test -f /docker-entrypoint-initdb.d/seed-data.sql
-- =============================================================================

-- Demo Users (Pass: DemoPass123!)
-- Hash generated via bcrypt (cost factor 12)
INSERT INTO users (id, email, password_hash, full_name, account_type, city, preferred_sector, created_at, updated_at)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'student@pharmapath.edu', '$2b$12$6DM0nTLeOTSt0KofmiNQ.uI.fKW2Ou6NtBPMssCTlwdN7TW0f3Cjy', 'Laila Al-Husseini', 'student', 'amman', 'community', NOW(), NOW()),
  ('00000000-0000-0000-0000-000000000002', 'coord@pharmapath.edu', '$2b$12$6DM0nTLeOTSt0KofmiNQ.uI.fKW2Ou6NtBPMssCTlwdN7TW0f3Cjy', 'Dr. Tariq Mansour', 'coordinator', NULL, NULL, NOW(), NOW())
ON CONFLICT (email) DO NOTHING;

-- Demo Pharmacy Profile for Coordinator
INSERT INTO pharmacy_details (id, coordinator_id, pharmacy_name, license_number, city, detailed_address,
 contact_phone, contact_email, description, created_at, updated_at)
VALUES (
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000002',
  'Al-Amal Clinical Pharmacy',
  'JFDA-PH-2024-889',
  'amman',
  'Amman - Medina St. Bldg 44',
  '+962 7 9123 4567',
  'coord@pharmapath.edu',
  'Premier accredited community training pharmacy in West Amman.',
  NOW(),
  NOW()
)
ON CONFLICT (coordinator_id) DO NOTHING;

-- Demo Training Opportunities
INSERT INTO training_opportunities (
  id, slug, coordinator_id, pharmacy_id, title_ar, title_en, sector, city,
  detailed_location_ar, detailed_location_en, available_seats, total_seats,
  shift_type, focus_area, schedule_and_hours_ar, schedule_and_hours_en,
  start_date, end_date, program_summary_ar, program_summary_en,
  requirements_ar, requirements_en, status
)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'opp-community-amman-01',
   '00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
   'Community Pharmacy Training - Patient Counseling', 'Community Pharmacy Training - Patient Counseling',
   'community', 'amman',
   'Amman - Medina St.', 'Amman - Medina St.',
   4, 4, 'morning', 'counseling',
   'Sunday - Thursday | 8:30 AM - 2:30 PM', 'Sunday - Thursday | 8:30 AM - 2:30 PM',
   CURRENT_DATE + INTERVAL '14 days', CURRENT_DATE + INTERVAL '105 days',
   'Training in patient counseling and prescription dispensing.', 'Training in patient counseling and prescription dispensing.',
   ARRAY['Basic pharmacology knowledge', 'Formal training letter from faculty'], ARRAY['Basic pharmacology knowledge', 'Formal training letter from faculty'],
   'active'),
  ('22222222-2222-2222-2222-222222222222', 'opp-hospital-irbid-01',
   '00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
   'Clinical Pharmacy Training - Inpatient Rounds', 'Clinical Pharmacy Training - Inpatient Rounds',
   'hospital', 'irbid',
   'Irbid - Specialty Hospital', 'Irbid - Specialty Hospital',
   2, 2, 'evening', 'clinical',
   'Sunday - Wednesday | 3:00 PM - 9:00 PM', 'Sunday - Wednesday | 3:00 PM - 9:00 PM',
   CURRENT_DATE + INTERVAL '21 days', CURRENT_DATE + INTERVAL '120 days',
   'Clinical rotation for inpatient medication reviews and rounds.', 'Clinical rotation for inpatient medication reviews and rounds.',
   ARRAY['Completion of clinical pharmacotherapy', 'Good academic standing'], ARRAY['Completion of clinical pharmacotherapy', 'Good academic standing'],
   'active')
ON CONFLICT (id) DO NOTHING;

SELECT 'Seed data inserted successfully';