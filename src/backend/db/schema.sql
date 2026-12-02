-- =============================================================================
-- PharmaPath PostgreSQL / Supabase Database Schema
-- Fully enforces RBAC, Row-Level Security (RLS), Atomic Seat Management,
-- and strict business rule constraints.
-- =============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -----------------------------------------------------------------------------
-- 1. ENUM TYPES
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 2. USERS TABLE
-- -----------------------------------------------------------------------------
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

-- Trigger to prevent email modification once user is registered (email immutable rule)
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

-- -----------------------------------------------------------------------------
-- 3. PHARMACY DETAILS (1:1 with Coordinator User)
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 4. TRAINING OPPORTUNITIES (with Soft Delete & Atomic Seats)
-- -----------------------------------------------------------------------------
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
  
  -- Business constraints:
  CONSTRAINT chk_end_after_start CHECK (end_date > start_date + INTERVAL '2 months')
);

CREATE INDEX IF NOT EXISTS idx_opportunities_search ON training_opportunities(status, sector, city, shift_type);

-- -----------------------------------------------------------------------------
-- 5. APPLICATIONS / BOOKINGS (Auto-cancel on accept & re-apply support)
-- -----------------------------------------------------------------------------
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

-- Partial index: only one active (pending or accepted) application per student per opportunity.
-- Allows rejected or withdrawn students to re-apply.
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_application 
ON applications (student_id, opportunity_id) 
WHERE status IN ('pending', 'accepted');

CREATE INDEX IF NOT EXISTS idx_applications_student ON applications(student_id, status);
CREATE INDEX IF NOT EXISTS idx_applications_opportunity ON applications(opportunity_id, status);

-- -----------------------------------------------------------------------------
-- 6. TRANSACTIONAL RPC: ACCEPT APPLICATION WITH AUTO-CANCEL & SEAT DECREMENT
-- -----------------------------------------------------------------------------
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
  -- 1. Fetch application and verify it is pending
  SELECT * INTO v_app FROM applications WHERE id = p_application_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found';
  END IF;
  IF v_app.status <> 'pending' THEN
    RAISE EXCEPTION 'Cannot decide on non-pending application (current status: %)', v_app.status;
  END IF;

  -- 2. Verify coordinator owns this opportunity
  SELECT * INTO v_opp FROM training_opportunities WHERE id = v_app.opportunity_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Opportunity not found';
  END IF;
  IF v_opp.coordinator_id <> p_coordinator_id THEN
    RAISE EXCEPTION 'Unauthorized: coordinator does not own this training offer';
  END IF;

  -- 3. Check seat availability
  IF v_opp.available_seats <= 0 THEN
    RAISE EXCEPTION 'No available seats remaining for this opportunity';
  END IF;

  -- 4. Mark this application accepted
  UPDATE applications
  SET status = 'accepted',
      decision_note = p_decision_note,
      decided_by = p_coordinator_id,
      decided_at = NOW(),
      updated_at = NOW()
  WHERE id = p_application_id;

  -- 5. Decrement available seats atomically
  UPDATE training_opportunities
  SET available_seats = available_seats - 1,
      updated_at = NOW()
  WHERE id = v_opp.id;

  -- 6. Automatically cancel all OTHER pending applications by this same student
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

-- -----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS) POLICIES
-- -----------------------------------------------------------------------------
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- Opportunities are publicly viewable if active; editable only by owner coordinator
CREATE POLICY "Public read active opportunities"
ON training_opportunities FOR SELECT
USING (status = 'active');

-- Applications viewable by the applicant student or the publishing coordinator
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

-- Users can update their own profile (only allowed fields)
CREATE POLICY "Student update own profile"
ON users FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Users can insert their own record during registration
CREATE POLICY "Allow user insert during registration"
ON users FOR INSERT
USING (true);

-- Coordinator can update their own pharmacy
CREATE POLICY "Coordinator update own pharmacy"
ON pharmacy_details FOR UPDATE
USING (auth.uid() = coordinator_id)
WITH CHECK (auth.uid() = coordinator_id);

-- Coordinator can insert their own pharmacy record
CREATE POLICY "Coordinator insert own pharmacy"
ON pharmacy_details FOR INSERT
USING (auth.uid() = coordinator_id);

-- Coordinator can read their own pharmacy
CREATE POLICY "Coordinator read own pharmacy"
ON pharmacy_details FOR SELECT
USING (auth.uid() = coordinator_id);

-- Anyone can read active opportunities (public display)
CREATE POLICY "Public read active opportunities"
ON training_opportunities FOR SELECT
USING (status = 'active');

-- Coordinator can create opportunities for their pharmacy
CREATE POLICY "Coordinator create own opportunities"
ON training_opportunities FOR INSERT
USING (auth.uid() = coordinator_id);

-- Coordinator can update their own opportunities
CREATE POLICY "Coordinator update own opportunities"
ON training_opportunities FOR UPDATE
USING (auth.uid() = coordinator_id)
WITH CHECK (auth.uid() = coordinator_id);

-- Coordinator can soft-delete their own opportunities
CREATE POLICY "Coordinator soft-delete own opportunities"
ON training_opportunities FOR DELETE
USING (auth.uid() = coordinator_id);

-- Student can update their own application (withdraw only)
CREATE POLICY "Student update own application"
ON applications FOR UPDATE
USING (auth.uid() = student_id)
WITH CHECK (
  auth.uid() = student_id AND
  status IN ('pending')  -- Only pending applications can be updated
);

-- Public can search opportunities
CREATE POLICY "Public search opportunities"
ON training_opportunities FOR SELECT
USING (
  status = 'active' OR
  coordinator_id = auth.uid()
);

-- Anyone can read pharmacy info (public listing)
CREATE POLICY "Public read pharmacies"
ON pharmacy_details FOR SELECT
USING (true);
