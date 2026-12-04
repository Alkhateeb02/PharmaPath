-- =============================================================================
-- PharmaPath Database Initialization Script
-- This script is run by PostgreSQL on first container startup
-- =============================================================================

-- Load schema definitions
\set ON_ERROR_STOP on

-- Create ENUM types
DO $$ BEGIN
  CREATE TYPE account_type_enum AS ENUM ('student', 'coordinator', 'admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE sector_enum AS ENUM ('community', 'hospital', 'company', 'factory');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE city_enum AS ENUM ('amman', 'irbid', 'zarqa', 'salt', 'aqaba', 'madaba');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE shift_type_enum AS ENUM ('morning', 'evening', 'flexible');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE focus_area_enum AS ENUM ('counseling', 'clinical', 'regulatory', 'quality', 'compounding');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE opportunity_status_enum AS ENUM ('active', 'archived', 'deleted');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE application_status_enum AS ENUM ('pending', 'accepted', 'rejected', 'withdrawn', 'canceled');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create tables (schema.sql content)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  account_type account_type_enum NOT NULL,
  city VARCHAR(60),
  preferred_sector sector_enum,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger to prevent email modification
CREATE OR REPLACE FUNCTION prevent_email_update()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.email <> OLD.email THEN
    RAISE EXCEPTION 'Email is immutable and cannot be modified after registration';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_prevent_email_update ON users;
CREATE TRIGGER trigger_prevent_email_update
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION prevent_email_update();

-- Pharmacy Details Table
CREATE TABLE IF NOT EXISTS pharmacy_details (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  coordinator_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pharmacy_name VARCHAR(150) NOT NULL,
  license_number VARCHAR(50),
  city VARCHAR(60) NOT NULL DEFAULT 'amman',
  detailed_address VARCHAR(300) NOT NULL DEFAULT '',
  contact_phone VARCHAR(30) NOT NULL DEFAULT '',
  contact_email VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Training Opportunities Table
CREATE TABLE IF NOT EXISTS training_opportunities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug VARCHAR(120) UNIQUE,
  coordinator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  pharmacy_id UUID NOT NULL REFERENCES pharmacy_details(id) ON DELETE RESTRICT,
  title_ar VARCHAR(200) NOT NULL,
  title_en VARCHAR(200),
  sector sector_enum NOT NULL,
  city city_enum NOT NULL,
  detailed_location_ar VARCHAR(250) NOT NULL,
  detailed_location_en VARCHAR(250),
  available_seats INTEGER NOT NULL CHECK (available_seats >= 0),
  total_seats INTEGER NOT NULL CHECK (total_seats >= 1),
  shift_type shift_type_enum NOT NULL,
  focus_area focus_area_enum NOT NULL,
  schedule_and_hours_ar VARCHAR(200) NOT NULL,
  schedule_and_hours_en VARCHAR(200),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  program_summary_ar TEXT NOT NULL,
  program_summary_en TEXT,
  requirements_ar TEXT[] NOT NULL DEFAULT '{}',
  requirements_en TEXT[] DEFAULT '{}',
  status opportunity_status_enum NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT chk_end_after_start CHECK (end_date > start_date + INTERVAL '2 months')
);

CREATE INDEX IF NOT EXISTS idx_opportunities_search ON training_opportunities(status, sector, city, shift_type);

-- Applications Table
CREATE TABLE IF NOT EXISTS applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  opportunity_id UUID NOT NULL REFERENCES training_opportunities(id) ON DELETE RESTRICT,
  student_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  preferred_shift shift_type_enum,
  student_university VARCHAR(150) NOT NULL,
  student_academic_year VARCHAR(50) NOT NULL,
  student_phone VARCHAR(30) NOT NULL,
  student_note TEXT NOT NULL,
  status application_status_enum NOT NULL DEFAULT 'pending',
  decision_note TEXT,
  decided_by UUID REFERENCES users(id),
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_application
ON applications (student_id, opportunity_id)
WHERE status IN ('pending', 'accepted');

CREATE INDEX IF NOT EXISTS idx_applications_student ON applications(student_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_opportunity ON applications(opportunity_id, status);

-- Accept Application Function
CREATE OR REPLACE FUNCTION accept_application(
  p_application_id UUID,
  p_coordinator_id UUID,
  p_decision_note TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_app RECORD;
  v_opp RECORD;
BEGIN
  SELECT * INTO v_app FROM applications WHERE id = p_application_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found';
  END IF;
  IF v_app.status <> 'pending' THEN
    RAISE EXCEPTION 'Cannot decide on non-pending application (current status: %)', v_app.status;
  END IF;

  SELECT * INTO v_opp FROM training_opportunities WHERE id = v_app.opportunity_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Opportunity not found';
  END IF;
  IF v_opp.coordinator_id <> p_coordinator_id THEN
    RAISE EXCEPTION 'Unauthorized: coordinator does not own this training offer';
  END IF;

  IF v_opp.available_seats <= 0 THEN
    RAISE EXCEPTION 'No available seats remaining for this opportunity';
  END IF;

  UPDATE applications
  SET status = 'accepted',
      decision_note = p_decision_note,
      decided_by = p_coordinator_id,
      decided_at = NOW(),
      updated_at = NOW()
  WHERE id = p_application_id;

  UPDATE training_opportunities
  SET available_seats = available_seats - 1,
      updated_at = NOW()
  WHERE id = v_opp.id;

  UPDATE applications
  SET status = 'canceled',
      decision_note = 'Automatically canceled because student accepted another training opportunity',
      decided_at = NOW(),
      updated_at = NOW()
  WHERE student_id = v_app.student_id
    AND id <> p_application_id
    AND status = 'pending';

  RETURN jsonb_build_object(
    'success', true,
    'applicationId', p_application_id,
    'remainingSeats', v_opp.available_seats - 1
  );
END;
$$ LANGUAGE plpgsql;

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Public read active opportunities"
ON training_opportunities FOR SELECT
USING (status = 'active');

CREATE POLICY "Student read own applications"
ON applications FOR SELECT
USING (auth.uid() = student_id);

CREATE POLICY "Coordinator read applications for their opportunities"
ON applications FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM training_opportunities o
    WHERE o.id = applications.opportunity_id
    AND o.coordinator_id = auth.uid()
  )
);

CREATE POLICY "Student update own profile"
ON users FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Allow user insert during registration"
ON users FOR INSERT
USING (true);

CREATE POLICY "Coordinator update own pharmacy"
ON pharmacy_details FOR UPDATE
USING (auth.uid() = coordinator_id)
WITH CHECK (auth.uid() = coordinator_id);

CREATE POLICY "Coordinator insert own pharmacy"
ON pharmacy_details FOR INSERT
USING (auth.uid() = coordinator_id);

CREATE POLICY "Coordinator read own pharmacy"
ON pharmacy_details FOR SELECT
USING (auth.uid() = coordinator_id);

CREATE POLICY "Public read pharmacies"
ON pharmacy_details FOR SELECT
USING (true);

-- =============================================================================
-- Seed Data: Demo Users (Pass: DemoPass123!)
-- =============================================================================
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

-- Seed Pharmacy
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

-- Seed Opportunities
INSERT INTO training_opportunities (
  id, slug, coordinator_id, pharmacy_id, title_ar, title_en, sector, city,
  detailed_location_ar, detailed_location_en, available_seats, total_seats,
  shift_type, focus_area, schedule_and_hours_ar, schedule_and_hours_en,
  start_date, end_date, program_summary_ar, program_summary_en,
  requirements_ar, requirements_en, status
)
VALUES (
  '20000000-0000-0000-0000-000000000001',
  'opp-community-amman-01',
  '00000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000001',
  'تدريب صيدلة المجتمع والرعاية الدوائية',
  'Community Pharmacy & Patient Care Training',
  'community',
  'amman',
  'عمان — شارع المدينة المنورة، مجمع الأمل',
  'Amman — Medina St., Al-Amal Complex',
  4, 4,
  'morning',
  'counseling',
  'الأحد – الخميس | 08:30 صباحاً – 02:30 ظهراً',
  'Sun – Thu | 08:30 AM – 02:30 PM',
  CURRENT_DATE + INTERVAL '14 days',
  CURRENT_DATE + INTERVAL '105 days',
  'برنامج تدريبي يركز على صرف الوصفات، التثقيف الدوائي، ومراجعة التداخلات الدوائية لمرضى الأمراض المزمنة.',
  'Comprehensive training covering prescription dispensing, patient counseling, and chronic disease interaction reviews.',
  ARRAY['اجتياز مساق علم الأدوية 1', 'كتاب تدريب رسمي من الكلية'],
  ARRAY['Completed Pharmacology I', 'Official faculty training letter'],
  'active'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO training_opportunities (
  id, slug, coordinator_id, pharmacy_id, title_ar, title_en, sector, city,
  detailed_location_ar, detailed_location_en, available_seats, total_seats,
  shift_type, focus_area, schedule_and_hours_ar, schedule_and_hours_en,
  start_date, end_date, program_summary_ar, program_summary_en,
  requirements_ar, requirements_en, status
)
VALUES (
  '20000000-0000-0000-0000-000000000002',
  'opp-hospital-irbid-01',
  '00000000-0000-0000-0000-000000000002',
  '10000000-0000-0000-0000-000000000001',
  'تدريب الصيدلة السريرية والجولات الطبية',
  'Clinical Pharmacy & Inpatient Rounds Training',
  'hospital',
  'irbid',
  'إربد — المستشفى التخصصي، قسم الرعاية المركزة',
  'Irbid — Specialty Hospital, ICU & Inpatient Ward',
  2, 2,
  'evening',
  'clinical',
  'الأحد – الأربعاء | 03:00 مساءً – 09:00 مساءً',
  'Sun – Wed | 03:00 PM – 09:00 PM',
  CURRENT_DATE + INTERVAL '21 days',
  CURRENT_DATE + INTERVAL '120 days',
  'تدريب سريري يرافق الجولات الطبية، متابعة الجرعات الكلوية، وبروتوكولات المضادات الحيوية.',
  'Clinical rotation focused on medical rounds, renal dose adjustments, and antibiotic stewardship protocols.',
  ARRAY['اجتياز مساق الصيدلة السريرية والعلاجيات', 'معدل تراكمي جيد فما فوق'],
  ARRAY['Completed Clinical Pharmacy & Therapeutics', 'Good academic standing'],
  'active'
)
ON CONFLICT (id) DO NOTHING;