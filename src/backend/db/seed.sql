-- =============================================================================
-- PharmaPath Seed Data (Demo Users, Pharmacies, Opportunities, References)
-- =============================================================================

-- 1. Insert Demo Users (Pass: DemoPass123!)
-- Hash generated via bcrypt (cost factor 12)
INSERT INTO users (id, email, password_hash, full_name, account_type)
VALUES 
  (
    '00000000-0000-0000-0000-000000000001',
    'student@pharmapath.edu',
    '$2a$12$6KkZ3y6oG2J4B3gYkX0xOeiVvQ.W3eNf.8J/wW3b8V7r/mXg4Zt1a',
    'Laila Al-Husseini',
    'student'
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'coord@pharmapath.edu',
    '$2a$12$6KkZ3y6oG2J4B3gYkX0xOeiVvQ.W3eNf.8J/wW3b8V7r/mXg4Zt1a',
    'Dr. Tariq Mansour',
    'coordinator'
  )
ON CONFLICT (email) DO NOTHING;

-- 2. Insert Demo Pharmacy Profile for Coordinator
INSERT INTO pharmacy_details (
  id,
  coordinator_id,
  pharmacy_name,
  license_number,
  city,
  detailed_address,
  contact_phone,
  contact_email,
  description
)
VALUES (
  '10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000002',
  'Al-Amal Clinical Pharmacy',
  'JFDA-PH-2024-889',
  'amman',
  'Amman — Medina St. Bldg 44',
  '+962 7 9123 4567',
  'coord@pharmapath.edu',
  'Premier accredited training community pharmacy in West Amman focusing on outpatient counseling and antimicrobial stewardship.'
)
ON CONFLICT (coordinator_id) DO NOTHING;

-- 3. Insert Demo Training Opportunities
INSERT INTO training_opportunities (
  id,
  slug,
  coordinator_id,
  pharmacy_id,
  title_ar,
  title_en,
  sector,
  city,
  detailed_location_ar,
  detailed_location_en,
  available_seats,
  total_seats,
  shift_type,
  focus_area,
  schedule_and_hours_ar,
  schedule_and_hours_en,
  start_date,
  end_date,
  program_summary_ar,
  program_summary_en,
  requirements_ar,
  requirements_en,
  status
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
  4,
  4,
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
),
(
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
  2,
  2,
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
