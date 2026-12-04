-- =============================================================================
-- PharmaPath Seed Data (Demo Users, Pharmacies, Opportunities)
-- Run this manually in PostgreSQL to seed the database
-- =============================================================================

-- 1. Insert Demo Users (Pass: DemoPass123!)
-- Hash generated via bcrypt (cost factor 12)
INSERT INTO users (id, email, password_hash, full_name, account_type, city, preferred_sector, created_at, updated_at)
VALUES
  (
    '00000000-0000-0000-0000-000000000001',
    'student@pharmapath.edu',
    '$2a$12$6KkZ3y6oG2J4B3gYkX0xOeiVvQ.W3eNf.8J/wW3b8V7r/mXg4Zt1a',
    'Laila Al-Husseini',
    'student',
    'amman',
    'community',
    NOW(),
    NOW()
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'coord@pharmapath.edu',
    '$2a$12$6KkZ3y6oG2J4B3gYkX0xOeiVvQ.W3eNf.8J/wW3b8V7r/mXg4Zt1a',
    'Dr. Tariq Mansour',
    'coordinator',
    NULL,
    NULL,
    NOW(),
    NOW()
  )
ON CONFLICT (email) DO NOTHING;

-- 2. Insert Demo Pharmacy Profile for Coordinator
INSERT INTO pharmacy_details (id, coordinator_id, pharmacy_name, license_number, city, detailed_address,
 contact_phone, contact_email, description, created_at, updated_at)
VALUES (
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000002',
  'Al-Amal Clinical Pharmacy',
  'JFDA-PH-2024-889',
  'amman',
  'Amman — Medina St. Bldg 44',
  '+962 7 9123 4567',
  'coord@pharmapath.edu',
  'Premier accredited community training pharmacy in West Amman focusing on outpatient counseling and antimicrobial stewardship.',
  NOW(),
  NOW()
)
ON CONFLICT (coordinator_id) DO NOTHING;