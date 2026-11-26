# PharmaPath Backend & Architecture Session Summary
**Date:** November 26, 2026  
**Environment:** Next.js 16 (Turbopack) · React 19 · Node.js LTS (v26.13.1) · PostgreSQL / Supabase · Vitest

---

## 1. Executive Summary
During this session, we transformed PharmaPath from a frontend-only mock template into a secure, tested, full-stack application with a clean backend architecture, PostgreSQL database schema, security controls, and live API endpoints.

---

## 2. Domain Model & Business Logic Specifications
All architectural decisions and domain rules were locked in [`BACKEND_CLASSES.md`](./src/backend/BACKEND_CLASSES.md):

1. **`User` Entity**:
   - Roles: `'student'`, `'coordinator'`, `'admin'`.
   - **Email Immutability**: Email is strictly read-only after registration.
   - **Password Complexity**: Minimum 8 characters, requiring at least one lowercase letter, one uppercase letter, one digit, and one special character.
   - **Role Check on Login**: Prevents role spoofing (e.g., students attempting login under the coordinator tab receive an explicit error).

2. **`PharmacyDetails` Entity**:
   - Independent 1:1 relationship with coordinator accounts.
   - Automatically created upon coordinator registration.
   - `contactEmail` is immutable and automatically mirrors `User.email`.
   - `licenseNumber` is optional and editable.

3. **`TrainingOpportunity` Entity**:
   - Date validation: `startDate >= today + 7 days` (must be at least 1 week ahead).
   - Duration validation: `endDate > startDate + 2 months` (must be more than 2 calendar months).
   - Seats: Atomic check-and-decrement on acceptance (`1..50`).
   - Single-Language Fallback: Text fields automatically fall back between Arabic and English.
   - Soft Delete: Sets `status = 'deleted'` and `deletedAt = now()` to preserve historical student records.

4. **`Application` (`Booking`) Entity**:
   - Students can hold multiple concurrent applications in `'pending'` state.
   - **Auto-Cancellation Rule**: When a coordinator accepts an application, all other pending applications for that student are automatically canceled.
   - **Re-application Rule**: Students whose applications were rejected or withdrawn can re-apply.
   - **Pending-Only Withdrawal**: Applications can only be withdrawn while `'pending'`.
   - Coordinator decisions (`'accepted'` / `'rejected'`) are final.

5. **`DrugReference` Catalog**:
   - Curated catalog of official regulatory and clinical sources (JFDA, DailyMed, WHO eEML, MedlinePlus, LactMed, PubMed).

6. **`DrugAssistantService` (AI Pharmacology Tutor)**:
   - Uses `@google/genai` (Gemini 2.5 Flash) with `GEMINI_API_KEY`.
   - Includes automatic offline/quota fallback to a local pharmacological knowledge base (metformin, ciprofloxacin, warfarin, amoxicillin).
   - Strict educational scope (prohibits patient-specific dosing/prescriptions) and automatically attaches verified clinical links and mandatory disclaimers.

---

## 3. Security Architecture
Documented in detail in [`SECURITY.md`](./src/backend/SECURITY.md):

- **JWT Session Storage**:
  - **2-Hour Access Token** stored in secure, `HttpOnly; SameSite=Lax` cookies.
  - Inaccessible to client JavaScript, neutralizing token theft via XSS.
- **Silent Renewal**:
  - 30-day `refreshToken` cookie allows `getAuthenticatedUser()` and `/api/auth/refresh` to renew 2-hour access tokens seamlessly without forcing users to re-login.
- **Session Revocation on Logout**:
  - `POST /api/auth/logout` explicitly sets `maxAge: 0` on both cookies, terminating the session immediately.
- **Password Hashing**:
  - `bcryptjs` with salt work factor of **12**.
- **Input Validation**:
  - Strict Zod schemas with `.strict()` mode stripping unrecognized fields to prevent mass-assignment attacks.
- **Rate Limiting**:
  - Sliding-window in-memory rate limiter:
    - Auth routes: 5 req/min per IP (brute-force defense).
    - AI Assistant: 10 req/min per IP (quota protection).
    - General routes: 60 req/min per IP.

---

## 4. Database Layer (PostgreSQL & Supabase)
- **Live Supabase Connection**: Connected and verified against `https://uipxqqwnqrksbcmkqnow.supabase.co`.
- **DDL Schema ([`schema.sql`](./src/backend/db/schema.sql))**:
  - Tables: `users`, `pharmacy_details`, `training_opportunities`, `applications`.
  - Database Trigger: `prevent_email_update()` enforces email immutability at the SQL level.
  - Transactional RPC: `accept_application(application_id, coordinator_id)` atomically decrements seats, accepts the applicant, and cancels conflicting student applications.
  - Row Level Security (RLS) policies.
- **Seed Data ([`seed.sql`](./src/backend/db/seed.sql))**:
  - Initialized with demo users:
    - Student: `student@pharmapath.edu` / `DemoPass123!`
    - Coordinator: `coord@pharmapath.edu` / `DemoPass123!`
  - Demo pharmacy: `Al-Amal Clinical Pharmacy`.
  - Demo opportunities in Amman and Irbid.
- **Client & Adapters**:
  - [`client.ts`](./src/backend/db/client.ts) and [`repository.ts`](./src/backend/db/repository.ts) for Supabase API operations.

---

## 5. API Endpoints Built & Verified

| Endpoint | Method | Role | Description |
| :--- | :--- | :--- | :--- |
| `/api/auth/register` | `POST` | Public | Registers user, hashes password, sets 2-hour JWT + refresh cookies. |
| `/api/auth/login` | `POST` | Public | Role-matched login, sets 2-hour JWT + refresh cookies. |
| `/api/auth/logout` | `POST` | Auth | Deletes and expires both cookies (`maxAge: 0`). |
| `/api/auth/refresh` | `POST` | Auth | Renews 2-hour access token via refresh token. |
| `/api/auth/me` | `GET` | Auth | Returns current authenticated user and linked pharmacy. |
| `/api/opportunities` | `GET` | Public | Lists active opportunities with sector, city, and shift filters. |
| `/api/opportunities` | `POST` | Coordinator | Validates dates ($\ge 7$ days start, $> 2$ months end) and creates offer. |
| `/api/opportunities/[id]` | `GET` / `DELETE`| Coordinator | Detail retrieval and soft deletion. |
| `/api/bookings` | `GET` / `POST` | Student | Lists student bookings and submits new application. |
| `/api/bookings/[id]` | `DELETE` | Student | Withdraws application (only allowed while `pending`). |
| `/api/pharmacy/applications/[id]`| `PATCH` | Coordinator | Decides on application with auto-cancel and seat decrement. |
| `/api/pharmacy/profile` | `GET` / `PATCH` | Coordinator | Profile management with email immutability. |
| `/api/assistant` | `POST` | Public | AI drug assistant with rate limiting and fallback. |

---

## 6. Frontend Enhancements (Completed One by One)
1. **Reusable Input Field ([`InputField.jsx`](./src/components/ui/InputField.jsx))**:
   - Added password visibility eye toggle (`Eye` / `EyeOff`) to all password fields.
2. **Register Screen ([`RegisterScreen.jsx`](./src/screens/RegisterScreen.jsx))**:
   - Added `confirmPassword` input with pre-validation.
   - Connected form to live `POST /api/auth/register`.
3. **Login Screen ([`LoginScreen.jsx`](./src/screens/LoginScreen.jsx))**:
   - Connected form to live `POST /api/auth/login` with role mismatch checking.
4. **Student Application Modal ([`OpportunityDetailScreen.jsx`](./src/screens/OpportunityDetailScreen.jsx))**:
   - Replaced one-click booking with a comprehensive booking modal collecting University, Academic Year, Contact Phone, and Student Motivation Note.
   - Connected submission to `POST /api/bookings`.
5. **Dashboard Logout Actions**:
   - Connected student and coordinator header logout buttons to `POST /api/auth/logout`.

---

## 7. Testing & Quality Assurance
- **Vitest Suite**: 15 tests in [`backend.test.ts`](./src/backend/__tests__/backend.test.ts) and [`api.test.ts`](./src/backend/__tests__/api.test.ts).
- **Test Results**: All **15 tests passing** (0 failures).
- **Environment**: [`.env`](./.env) configured with keys and [`.env.example`](./.env.example) documented for the repository.
