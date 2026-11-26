# PharmaPath Backend Architecture & Implementation Analysis Report

**Workspace Analyzed:** `c:\Users\Moath\Desktop\PharmaPath\pharampath-work`  
**Base Commit:** `45bbf52` (`main`)  
**Report Purpose:** Complete end-to-end blueprint to transform PharmaPath from a `localStorage`/sample-data frontend prototype into a full-stack Next.js + Supabase (PostgreSQL) + AI-powered application—covering environment installation, dependencies, database schema, backend classes/methods, API endpoints, frontend integration fixes, testing, and finalization.

---

## 1. Executive Summary & Current Codebase Audit

PharmaPath is built on **Next.js 16.4.3 (App Router)** with **React 19.3.0**, **Tailwind CSS v4**, **Motion/GSAP/Lenis**, and bilingual **Arabic (`ar`, RTL) / English (`en`, LTR)** support via `i18next` and `react-i18next`.

### What Already Exists vs. What Is Missing

| Layer | Current State (Observed in Codebase) | Gap / What Needs to Be Built |
| :--- | :--- | :--- |
| **Runtime & Packages** | `node` and `npm` are not installed/available on `PATH`; `node_modules/` does not exist yet. | Install Node.js LTS, run `npm install`, and add missing backend/SSR/validation/AI packages. |
| **Database** | `@supabase/supabase-js` (`^2.118.0`) is listed in `package.json`, and `schema.md` outlines 2 draft tables (`profiles`, `training_opportunities`). Neither is connected. | Complete relational schema (6–7 tables), atomic PostgreSQL RPCs, triggers, indexes, RLS policies, and seed data. |
| **Authentication & Roles** | `LoginScreen.jsx` and `RegisterScreen.jsx` only toggle `localStorage` (`pharmapath_is_registered`) and redirect based on selected role (`student` / `coordinator`). | Real Supabase Auth (email/password, HTTP-only SSR cookies via `@supabase/ssr`), session middleware, and role-based access control. |
| **Opportunities & Search** | Hardcoded 6 sample items in `src/data/opportunitiesSample.js` + `localStorage` (`pharmapath_custom_opportunities`) filtered client-side in `OpportunitiesScreen.jsx`. | Database-backed queries with server/API filtering, pagination, dynamic `[id]` rendering, and coordinator CRUD. |
| **Student Dashboard & Bookings** | `src/data/studentDashboardData.js` stores bookings & profile in `localStorage`. `ACCEPTED_PLACEMENT` and `countdown` (`92` total / `48` completed / `44` remaining) are static constants. | Real bookings linked to `training_opportunities`, dynamic date-based countdown calculation, and live accepted placement resolution. |
| **Pharmacy / Coordinator Dashboard** | `src/data/pharmacyDashboardData.js` uses separate `localStorage` keys (`pharmapath_pharmacy_profile`, `pharmapath_pharmacy_applications`). Accepting/rejecting never updates student bookings or seat counts. | Unified `applications` table linking students and coordinator organizations, with transactional seat-count updates on acceptance. |
| **Drug Info Assistant** | `POST /api/assistant` (`src/app/api/assistant/route.js` -> `src/server/assistantChatHandler.js`) uses keyword matching across 4 topics in `SAMPLE_KNOWLEDGE_BASE` (`isSampleMode: true`). `ASSISTANT_SYSTEM_PROMPT` is unused (`void`). | Connect live LLM (e.g., Gemini API via `@google/genai`) with `ASSISTANT_SYSTEM_PROMPT`, Zod validation, rate limiting, and graceful fallback to `SAMPLE_KNOWLEDGE_BASE`. |
| **References** | 6 static entries in `src/data/referencesSample.js`. | Optional DB table (`drug_references`) + `GET /api/references` (or keep curated seed synced via DB). |

---

## 2. Complete File-by-File Inventory & Findings

### 2.1 Configuration & Root Files
- `package.json`: Next.js `16.4.3`, React `19.3.0`, `@supabase/supabase-js` `^2.118.0`, `i18next`, `react-i18next`, `next-themes`, `motion`, `gsap`, `lenis`, `lucide-react`, Tailwind v4, ESLint 9, TypeScript 5.
- `next.config.ts`: Enables `cacheComponents: true`, `partialPrefetching: true`, and Turbopack CSS loader for `@tailwindcss/turbopack`. **Important:** Because `cacheComponents: true` is enabled in Next 16, dynamic authenticated pages/API handlers must be careful with request-time cookies/headers and caching boundaries (read `node_modules/next/dist/docs/` after `npm install`, per `AGENTS.md`).
- `tsconfig.json`: `strict: true`, `allowJs: true`, path alias `@/*` -> `./src/*`.
- `schema.md`: Contains initial SQL for `public.profiles` and `public.training_opportunities`. Missing `organizations`, `applications`/`bookings`, seat integrity, `updated_at`, and RLS policies.
- `.gitignore`: Ignores `.env*`, `.next/`, `node_modules/`. No `.env.local` or `.env.example` exists yet.

### 2.2 App Routes (`src/app/`)
- `src/app/layout.jsx` & `src/app/template.jsx`: Root HTML (`lang="ar"`, `dir="rtl"`), Google Fonts (`Bricolage_Grotesque`, `Readex_Pro`, `IBM_Plex_Sans_Arabic`), `RootShell`, and React `<ViewTransition>`.
- `src/app/page.jsx`: Renders `HomeScreen`.
- `src/app/opportunities/page.jsx` & `src/app/opportunities/[id]/page.jsx`: Directory and detail views. `[id]/page.jsx` currently exports `opportunityStaticParams` (`generateStaticParams`) from `src/config/pageMetadata.js`, which only knows the 6 static sample IDs—this must support DB-backed dynamic IDs (`dynamicParams = true` + async DB metadata lookup).
- `src/app/dashboard/page.jsx`: Student dashboard (`DashboardScreen`). Currently unprotected.
- `src/app/pharmacy-dashboard/page.jsx`: Coordinator/pharmacy dashboard (`PharmacyDashboardScreen`). Currently unprotected.
- `src/app/auth/login/page.jsx` & `src/app/auth/register/page.jsx`: Auth screens.
- `src/app/assistant/page.jsx`: Redirects to `/` (`redirect('/')`) because the assistant runs primarily via the floating widget (`AssistantFloatingLauncher.jsx`), though `AssistantScreen.jsx` still exists.
- `src/app/references/page.jsx` & `src/app/about/page.jsx`: Static content screens.
- `src/app/api/assistant/route.js`: Exports `POST` -> `handleAssistantPost`. Only API route currently in the repo.

### 2.3 Frontend Bugs / Mismatches Discovered That Affect Backend Integration
1. **Broken i18n keys (`cities.*` and `sectors.*`) in Dashboard Components:**
   - `src/components/dashboard/StudentProfileSection.jsx` (lines 64, 70, 180–201): Calls `t('cities.' + ...)` and `t('sectors.' + ... + '.name')`, and maps `CITIES.map((cityId) => ...)` treating `CITIES` as strings, whereas `CITIES` in `src/data/sectorsConfig.js` is an array of objects (`{ id, ar, en, label }`), and neither `src/locales/ar/common.json` nor `src/locales/en/common.json` contains `cities` or `sectors` keys.
   - `src/components/dashboard/BookingsHistorySection.jsx` (lines 121, 177) & `src/components/dashboard/AcceptedPharmacySection.jsx` (line 50): Call `t('sectors.${...}.short')` and `t('cities.${...}')` which are missing from `common.json`.
   - **Fix needed:** Either use `getCityById()` / `getSectorById()` + `pick()` from `LanguageProvider` (consistent with `PharmacyProfileSection.jsx` and `RegisterScreen.jsx`) or add `cities` and `sectors` dictionaries to both `common.json` files.
2. **Missing English Fields in `PharmacyAddOfferSection.jsx`:**
   - The form only collects Arabic/single-language inputs (`titleAr`, `locationAr`, `scheduleAr`, `summaryAr`, `requirementsAr`), while the database schema and cards expect bilingual `_ar` and `_en` fields. The form and API DTO should optionally accept English fields (and fall back cleanly when omitted).
3. **Disconnected Student & Coordinator Data Models:**
   - `studentDashboardData.js` (booking object) has `{ id, opportunityId, pharmacyName, sector, city, bookingDate, trainingPeriod, schedule, status, note }`.
   - `pharmacyDashboardData.js` (application object) has `{ id, studentName, studentNameEn, university, academicYear, email, phone, opportunityId, opportunityTitle, appliedDate, preferredShift, note, status }`.
   - In the backend, both views must read from the **same `applications` record** joined with `profiles` (student info) and `training_opportunities` + `organizations`.
4. **Student Profile Missing Academic Fields:**
   - `PharmacyApplicationsSection.jsx` renders `university`, `academicYear`, and `phone` for each student, but `RegisterScreen.jsx` and `StudentProfileSection.jsx` do not yet collect them. We should add optional `university`, `academic_year`, and `phone` to `profiles` and allow editing them in student profile / booking modal.
5. **Untrusted Auth State:**
   - `OpportunityDetailScreen.jsx` allows booking even when `isRegistered` is `false`. Backend must enforce authenticated `student` role on `POST /api/bookings`, and frontend should prompt login/register if unauthenticated.

---

## 3. Dependencies & Tools Needed

### 3.1 System Tools (Step 0 — Machine Setup)
1. **Node.js LTS (v20.x or v22.x)** + **npm** (currently not installed on the machine; install via `winget install OpenJS.NodeJS.LTS` or nodejs.org).
2. **Supabase Account & Project** (hosted Supabase, or local Docker + Supabase CLI for local Postgres development).
3. **LLM API Key** (e.g., Google Gemini API key for `@google/genai`, or OpenAI API key) for live `/api/assistant` responses.

### 3.2 Existing npm Dependencies (`package.json`)
Already declared (just need `npm install`):
- `next`: `16.4.3`, `react`: `19.3.0`, `react-dom`: `19.3.0`
- `@supabase/supabase-js`: `^2.118.0`
- `i18next`, `react-i18next`, `i18next-resources-to-backend`
- `lucide-react`, `motion`, `gsap`, `lenis`, `next-themes`

### 3.3 New npm Dependencies to Install
| Package | Type | Purpose |
| :--- | :--- | :--- |
| `@supabase/ssr` | `dependency` | Cookie-based Supabase Auth for Next.js App Router (Server Components, Route Handlers, `proxy.ts`/middleware session refresh). |
| `zod` | `dependency` | Strict schema validation for API request payloads, query params, and environment variables. |
| `@google/genai` | `dependency` | Official Google Gemini SDK to power `src/server/assistantChatHandler.js` using `ASSISTANT_SYSTEM_PROMPT` (alternatively `openai` if using OpenAI). |
| `vitest` | `devDependency` | Fast unit & API handler test runner (supports ESM/Next path aliases via `vite-tsconfig-paths`). |
| `vite-tsconfig-paths` | `devDependency` | Resolves `@/*` imports inside Vitest tests. |
| `supabase` | `devDependency` (optional) | CLI for local database migrations, diffing, and TypeScript/JSDoc schema verification. |

### 3.4 Environment Variables (`.env.local` & `.env.example`)
```env
# Supabase (Public + Server Secret)
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<supabase-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<supabase-service-role-key>   # Server-only! Never expose to client

# AI Drug Information Assistant
GEMINI_API_KEY=<google-gemini-api-key>
GEMINI_MODEL=gemini-2.5-flash

# App Config
NEXT_PUBLIC_SITE_URL=http://localhost:3000
ASSISTANT_RATE_LIMIT_PER_MIN=15
```

---

## 4. Database Design (Supabase PostgreSQL)

Expand `schema.md` into a normalized, production-ready relational schema inside `supabase/migrations/0001_init_schema.sql`.

### 4.1 Tables

1. **`public.profiles`** (1:1 with `auth.users`)
   - `id uuid primary key references auth.users(id) on delete cascade`
   - `role text not null check (role in ('student', 'coordinator'))`
   - `full_name text not null`
   - `full_name_en text`
   - `email text not null`
   - `phone text`
   - `city text check (city in ('amman', 'irbid', 'zarqa', 'salt', 'aqaba', 'madaba'))`
   - `preferred_sector text check (preferred_sector in ('community', 'hospital', 'company', 'factory'))`
   - `university_ar text` *(student)*
   - `university_en text` *(student)*
   - `academic_year_ar text` *(student)*
   - `academic_year_en text` *(student)*
   - `created_at timestamptz not null default now()`
   - `updated_at timestamptz not null default now()`

2. **`public.organizations`** (Pharmacies, Hospitals, Pharma Companies, Factories managed by coordinators)
   - `id uuid primary key default gen_random_uuid()`
   - `owner_id uuid not null unique references public.profiles(id) on delete cascade`
   - `name_ar text not null`
   - `name_en text`
   - `sector text not null check (sector in ('community', 'hospital', 'company', 'factory'))`
   - `city text not null check (city in ('amman', 'irbid', 'zarqa', 'salt', 'aqaba', 'madaba'))`
   - `location_detail_ar text`
   - `location_detail_en text`
   - `coordinator_name_ar text not null`
   - `coordinator_name_en text`
   - `contact_email text not null`
   - `contact_phone text not null`
   - `license_number text` *(e.g. `JFDA-TRN-2025-041`)*
   - `is_verified boolean not null default true`
   - `created_at timestamptz not null default now()`
   - `updated_at timestamptz not null default now()`

3. **`public.training_opportunities`** (Field training posts)
   - `id uuid primary key default gen_random_uuid()`
   - `slug text unique` *(supports clean IDs like `opp-community-amman-01` alongside UUIDs)*
   - `organization_id uuid not null references public.organizations(id) on delete cascade`
   - `sector text not null check (sector in ('community', 'hospital', 'company', 'factory'))`
   - `city text not null check (city in ('amman', 'irbid', 'zarqa', 'salt', 'aqaba', 'madaba'))`
   - `available_positions int not null default 1 check (available_positions >= 0)`
   - `total_positions int not null default 1 check (total_positions >= 1)`
   - `working_hours text not null check (working_hours in ('morning', 'evening', 'flexible'))`
   - `available_from date not null`
   - `available_to date not null`
   - `active_weekdays int[] not null default '{0,1,2,3,4}'` *(0=Sun..6=Sat for Student Dashboard calendar strip)*
   - `interest text not null check (interest in ('counseling', 'clinical', 'regulatory', 'quality', 'compounding'))`
   - `title_ar text not null`
   - `title_en text`
   - `organization_ar text not null`
   - `organization_en text`
   - `location_detail_ar text not null`
   - `location_detail_en text`
   - `schedule_ar text not null`
   - `schedule_en text`
   - `requirements_ar text[] not null default '{}'`
   - `requirements_en text[] not null default '{}'`
   - `summary_ar text not null`
   - `summary_en text`
   - `coordinator_ar text not null`
   - `coordinator_en text`
   - `contact_email text not null`
   - `contact_phone text not null`
   - `is_active boolean not null default true`
   - `created_at timestamptz not null default now()`
   - `updated_at timestamptz not null default now()`

4. **`public.applications`** (Unifies student bookings and pharmacy applications)
   - `id uuid primary key default gen_random_uuid()`
   - `opportunity_id uuid not null references public.training_opportunities(id) on delete cascade`
   - `student_id uuid not null references public.profiles(id) on delete cascade`
   - `organization_id uuid not null references public.organizations(id) on delete cascade`
   - `preferred_shift text not null default 'morning' check (preferred_shift in ('morning', 'evening', 'flexible'))`
   - `student_note text`
   - `coordinator_note_ar text`
   - `coordinator_note_en text`
   - `status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'withdrawn'))`
   - `applied_at timestamptz not null default now()`
   - `decided_at timestamptz`
   - `decided_by uuid references public.profiles(id)`
   - `unique (opportunity_id, student_id)` *(prevents duplicate booking for the same opportunity)*

5. **`public.drug_references`** (Curated regulatory & clinical links)
   - `id text primary key`
   - `category_ar text not null`, `category_en text not null`
   - `title_ar text not null`, `title_en text not null`
   - `organization text not null`
   - `url text not null`
   - `when_to_use_ar text not null`, `when_to_use_en text not null`
   - `sort_order int not null default 0`

6. **`public.assistant_logs`** (Optional: rate limiting & educational query telemetry without storing PHI)
   - `id uuid primary key default gen_random_uuid()`
   - `user_id uuid references public.profiles(id) on delete set null`
   - `ip_hash text`
   - `language text not null check (language in ('ar', 'en'))`
   - `is_sample_fallback boolean not null default false`
   - `created_at timestamptz not null default now()`

### 4.2 Database Functions (RPCs), Triggers & RLS Policies
- **Trigger `set_updated_at()`**: Auto-updates `updated_at` on `profiles`, `organizations`, `training_opportunities`.
- **Trigger `handle_new_user()`** on `auth.users`: Automatically creates `public.profiles` (and an initial `public.organizations` row if `raw_user_meta_data->>'role' = 'coordinator'`) upon Supabase registration.
- **Transactional RPC `decide_application(p_application_id uuid, p_decision text, p_note_ar text, p_note_en text)`**:
  - Verifies caller is the `owner_id` of the application's `organization_id`.
  - Locks `training_opportunities` row `FOR UPDATE`.
  - If transitioning `pending`/`rejected` -> `accepted`: ensures `available_positions > 0` and decrements `available_positions` by 1.
  - If transitioning `accepted` -> `rejected`: increments `available_positions` by 1.
  - Updates `status`, `decided_at = now()`, `decided_by = auth.uid()`, and notes atomically.
- **Row Level Security (RLS):**
  - `training_opportunities` & `drug_references`: `SELECT` public where `is_active = true`; `INSERT/UPDATE/DELETE` restricted to owning coordinator (`organization_id IN (SELECT id FROM organizations WHERE owner_id = auth.uid())`).
  - `profiles`: Users can `SELECT/UPDATE` their own profile; coordinators can read basic student fields (`full_name`, `university_*`, `academic_year_*`, `email`, `phone`) for applicants to their opportunities.
  - `organizations`: Public `SELECT` on verified orgs; `INSERT/UPDATE` only by `owner_id = auth.uid()`.
  - `applications`: Student can `SELECT/INSERT/UPDATE (withdraw)` where `student_id = auth.uid()`; Coordinator can `SELECT/UPDATE (accept/reject)` where `organization_id` is owned by `auth.uid()`.

---

## 5. Backend Architecture: Classes, Services & Methods (`src/server/`)

Organize the backend cleanly under `src/server/` using a layered architecture:
```text
src/server/
├── config/
│   └── env.js                  # Zod-validated environment config
├── db/
│   ├── supabaseServer.js       # Cookie-aware SSR client (@supabase/ssr)
│   └── supabaseAdmin.js        # Service-role client (server-only admin/triggers)
├── errors/
│   └── AppError.js             # AppError, ValidationError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError
├── http/
│   ├── apiHandler.js           # Unified try/catch wrapper, Zod parsing, HTTP status mapping
│   └── rateLimiter.js          # Sliding-window rate limiter (per IP/user) for /api/assistant & auth
├── mappers/
│   ├── opportunityMapper.js    # Maps snake_case DB rows <-> bilingual frontend DTOs ({ title: { ar, en }, ... })
│   ├── applicationMapper.js    # Maps application rows -> Student Booking DTO & Coordinator Application DTO
│   └── profileMapper.js        # Maps profiles & organizations -> Frontend profile DTOs
├── services/
│   ├── AuthService.js
│   ├── ProfileService.js
│   ├── OpportunityService.js
│   ├── ApplicationService.js
│   ├── DashboardService.js
│   ├── ReferenceService.js
│   └── AssistantService.js
├── validators/
│   ├── authSchemas.js
│   ├── opportunitySchemas.js
│   ├── bookingSchemas.js
│   ├── profileSchemas.js
│   └── assistantSchemas.js
├── assistantChatHandler.js     # Existing handler refactored to call AssistantService
└── assistantSystemPrompt.js    # Existing system prompt & mandatory disclaimer
```

### Detailed Class & Method Design

#### 5.1 `AuthService` (`src/server/services/AuthService.js`)
- `register({ role, fullName, email, password, city, sector, organizationName, licenseNumber })`: Calls `supabase.auth.signUp()` with `options.data` metadata (`role`, `full_name`, `city`, `preferred_sector`), creates/verifies `profiles` (and `organizations` for coordinators), returns `{ user, profile, redirectPath }`.
- `login({ email, password, expectedRole })`: Calls `supabase.auth.signInWithPassword()`, fetches `profiles.role`, validates role match if `expectedRole` provided (or returns actual role), returns `{ user, profile, redirectPath }`.
- `logout()`: Calls `supabase.auth.signOut()` and clears session cookies.
- `getSessionContext()`: Returns `{ user, profile, organization }` or `null`.
- `requireAuth(requiredRole?)`: Throws `UnauthorizedError` (401) if unauthenticated or `ForbiddenError` (403) if role mismatches.

#### 5.2 `ProfileService` (`src/server/services/ProfileService.js`)
- `getStudentProfile(userId)`: Fetches `profiles` row mapped to frontend shape.
- `updateStudentProfile(userId, dto)`: Validates & updates `full_name`, `full_name_en`, `city`, `preferred_sector`, `phone`, `university_ar`, `academic_year_ar`.
- `getOrganizationProfile(coordinatorId)`: Fetches `organizations` row owned by coordinator.
- `updateOrganizationProfile(coordinatorId, dto)`: Updates pharmacy/institution name, coordinator name, email, phone, city, sector, license number.

#### 5.3 `OpportunityService` (`src/server/services/OpportunityService.js`)
- `listOpportunities(filters)`: Queries `training_opportunities` (`is_active = true`) with server-side filters:
  - `q` (`ilike` across `title_ar`, `title_en`, `organization_ar`, `organization_en`, `city`, `summary_ar`, `summary_en`)
  - `sector`, `city`, `workingHours`, `interest`
  - `dateFrom` (`available_to >= dateFrom`), `dateTo` (`available_from <= dateTo`)
  - `page`, `limit` pagination + total count.
- `getOpportunityById(idOrSlug)`: Fetches by UUID `id` OR `slug` (preserves compatibility with existing URLs like `/opportunities/opp-community-amman-01`).
- `listCoordinatorOffers(coordinatorId)`: Lists all opportunities belonging to the coordinator's organization.
- `createOpportunity(coordinatorId, dto)`: Resolves coordinator's `organization_id`, validates `dateTo >= dateFrom`, inserts bilingual fields (auto-filling `_en` fallback if omitted), returns mapped opportunity DTO.
- `updateOpportunity(idOrSlug, coordinatorId, dto)`: Ownership check + partial update.
- `deleteOpportunity(idOrSlug, coordinatorId)`: Ownership check + soft-delete (`is_active = false`) or hard delete if zero applications exist.

#### 5.4 `ApplicationService` (`src/server/services/ApplicationService.js`)
- `applyForOpportunity(studentId, { opportunityId, preferredShift, studentNote })`:
  - Checks opportunity exists, `is_active = true`, `available_positions > 0`.
  - Checks no duplicate active application (`unique (opportunity_id, student_id)`).
  - Inserts into `applications` with `status = 'pending'`.
- `listStudentBookings(studentId, statusFilter?)`: Returns student's bookings joined with `training_opportunities` & `organizations`.
- `withdrawBooking(bookingId, studentId)`: Allows student to cancel a `pending` booking.
- `listCoordinatorApplications(coordinatorId, statusFilter?)`: Lists student applications for the coordinator's organization, joined with student `profiles` & opportunity title.
- `decideApplication(applicationId, coordinatorId, { status, noteAr, noteEn })`: Invokes the transactional PostgreSQL RPC `decide_application(...)` so seat counts and status transition atomically.

#### 5.5 `DashboardService` (`src/server/services/DashboardService.js`)
- `getStudentDashboard(studentId)`:
  - Fetches profile, all student bookings, and the latest `accepted` booking (if any).
  - Dynamically computes `countdown` (`totalDays`, `completedDays`, `remainingDays`, `progressPercent`, `stage`) from `available_from`, `available_to`, `decided_at`, and today's date (`UTC`).
  - Returns `{ profile, acceptedPlacement, bookings, stats }`.
- `getPharmacyDashboard(coordinatorId)`:
  - Fetches organization profile, published offers, and student applications.
  - Computes `{ pendingCount, acceptedCount, rejectedCount, totalOffers, totalAvailableSeats }`.
  - Returns `{ profile, offers, applications, stats }`.

#### 5.6 `ReferenceService` (`src/server/services/ReferenceService.js`)
- `listReferences(category?)`: Reads curated references from `drug_references` ordered by `sort_order`.

#### 5.7 `AssistantService` (`src/server/services/AssistantService.js`)
- `ask({ message, language, history, userId, ip })`:
  - Enforces rate limiting (`rateLimiter.js`).
  - Validates message length (e.g., 2–1000 chars) and language (`ar` | `en`).
  - If `GEMINI_API_KEY` is configured: sends `ASSISTANT_SYSTEM_PROMPT` + user question + safe conversation window to Gemini requesting structured JSON (`{ reply, references: [{ title, url }] }`) grounded in approved regulatory/clinical domains (`dailymed.nlm.nih.gov`, `jfda.jo`, `list.essentialmeds.org`, `medlineplus.gov`, `pubmed.ncbi.nlm.nih.gov`, `ncbi.nlm.nih.gov/books/NBK501922/`).
  - If API key is absent or provider fails: gracefully falls back to `SAMPLE_KNOWLEDGE_BASE` with `isSampleMode: true`.
  - Always attaches `MANDATORY_DISCLAIMER[lang]` and logs anonymized usage to `assistant_logs`.

---

## 6. Complete API Endpoints Specification

All endpoints live under `src/app/api/`, return consistent JSON (`{ ok: true, data: ... }` or `{ ok: false, error: { code, message, details } }`), and validate inputs with Zod.

| Method | Endpoint | Auth / Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Liveness & Supabase DB connectivity check. |
| `POST` | `/api/auth/register` | Public | Create Supabase Auth user + `profiles` (+ `organizations` if `coordinator`). |
| `POST` | `/api/auth/login` | Public | Authenticate email/password, set SSR session cookies, return role & profile. |
| `POST` | `/api/auth/logout` | Authenticated | Clear session cookies & sign out from Supabase. |
| `GET` | `/api/auth/me` | Authenticated | Return current `{ user, profile, organization }`. |
| `GET` | `/api/profile` | Authenticated | Fetch current user's `profiles` record. |
| `PATCH` | `/api/profile` | Authenticated | Update student/user profile fields. |
| `GET` | `/api/pharmacy/profile` | `coordinator` | Fetch coordinator's `organizations` profile. |
| `PATCH` | `/api/pharmacy/profile` | `coordinator` | Update organization name, contact info, city, sector, license. |
| `GET` | `/api/opportunities` | Public | Filterable list (`q`, `sector`, `city`, `workingHours`, `interest`, `dateFrom`, `dateTo`, `page`, `limit`). |
| `POST` | `/api/opportunities` | `coordinator` | Publish a new training opportunity under coordinator's organization. |
| `GET` | `/api/opportunities/[id]` | Public | Fetch single opportunity detail by UUID or `slug` + related opportunities. |
| `PATCH` | `/api/opportunities/[id]` | `coordinator` (owner) | Update opportunity details or toggle `is_active`. |
| `DELETE` | `/api/opportunities/[id]` | `coordinator` (owner) | Delete or archive opportunity. |
| `GET` | `/api/bookings` | `student` | List student's training applications/bookings (`?status=all\|pending\|accepted\|rejected`). |
| `POST` | `/api/bookings` | `student` | Submit a new booking for an `opportunityId`. |
| `DELETE` | `/api/bookings/[id]` | `student` (owner) | Withdraw a `pending` booking. |
| `GET` | `/api/dashboard/student` | `student` | Aggregated student dashboard payload (profile, dynamic countdown, accepted placement, bookings, stats). |
| `GET` | `/api/pharmacy/dashboard` | `coordinator` | Aggregated coordinator dashboard payload (org profile, offers, applications, stats). |
| `GET` | `/api/pharmacy/applications` | `coordinator` | List applications for coordinator's offers (`?status=...`). |
| `PATCH` | `/api/pharmacy/applications/[id]` | `coordinator` (owner) | Accept or reject an application (`{ status: 'accepted' \| 'rejected', noteAr?, noteEn? }`). |
| `GET` | `/api/references` | Public | List verified clinical & regulatory references. |
| `POST` | `/api/assistant` | Public / Optional Auth | Educational drug-info Q&A (live LLM + fallback + rate limit + mandatory disclaimer). |

---

## 7. Step-by-Step Execution Plan (Installing -> Building -> Finalizing)

### Phase 1: Environment Installation & Baseline Verification
1. Install **Node.js LTS** (v20 or v22) and verify `node -v` and `npm -v`.
2. In `c:\Users\Moath\Desktop\PharmaPath\pharampath-work`, install existing dependencies:
   ```powershell
   npm install
   ```
3. Install new backend & testing dependencies:
   ```powershell
   npm install @supabase/ssr zod @google/genai
   npm install -D vitest vite-tsconfig-paths
   ```
4. Read `node_modules/next/dist/docs/` for Next.js 16.4 App Router breaking changes (async `params`/`searchParams`, `cookies()`, `cacheComponents`, `proxy.ts` vs `middleware.ts`), per `AGENTS.md`.
5. Run baseline `npm run lint` and `npm run build` to confirm the unmodified frontend compiles cleanly.

### Phase 2: Supabase Project, Schema & Seed Setup
1. Create a Supabase project (or start local Supabase via CLI) and populate `.env.local` + commit `.env.example` (without secrets).
2. Write `supabase/migrations/0001_init_schema.sql` with all 6 tables, constraints, indexes, `handle_new_user()` trigger, `decide_application()` RPC, and RLS policies.
3. Write `supabase/seed.sql` migrating the 6 sample opportunities from `src/data/opportunitiesSample.js`, 6 references from `src/data/referencesSample.js`, and demo student/coordinator seed accounts (for dev testing).
4. Apply migration + seed and verify queries in Supabase SQL Editor.

### Phase 3: Backend Core Infrastructure (`src/server/`)
1. Implement `env.js`, `AppError.js`, `apiHandler.js`, `rateLimiter.js`.
2. Implement `supabaseServer.js` and `supabaseAdmin.js` using `@supabase/ssr`.
3. Add Next.js 16 session refresh & route-protection middleware (`src/proxy.ts` or `src/middleware.ts` per Next 16 docs) to protect `/dashboard` (`student`) and `/pharmacy-dashboard` (`coordinator`).
4. Implement all Zod validators in `src/server/validators/`.
5. Implement mappers in `src/server/mappers/` ensuring exact bilingual JSON shapes (`{ ar, en }`) expected by existing React components.

### Phase 4: Domain Services & API Route Handlers
1. Build `AuthService` + `/api/auth/{register,login,logout,me}`.
2. Build `ProfileService` + `/api/profile` & `/api/pharmacy/profile`.
3. Build `OpportunityService` + `/api/opportunities` & `/api/opportunities/[id]`.
4. Build `ApplicationService` & `DashboardService` + `/api/bookings`, `/api/bookings/[id]`, `/api/dashboard/student`, `/api/pharmacy/dashboard`, `/api/pharmacy/applications`, `/api/pharmacy/applications/[id]`.
5. Build `ReferenceService` + `/api/references`.
6. Upgrade `AssistantService` & `assistantChatHandler.js` (`POST /api/assistant`) with Gemini API + `ASSISTANT_SYSTEM_PROMPT` + rate limiting + fallback to `SAMPLE_KNOWLEDGE_BASE`.
7. Add `GET /api/health`.

### Phase 5: Frontend Integration & Bug Fixes (Replacing `localStorage`)
1. **Create API Client Helper (`src/lib/apiClient.js`)** + React auth/session context (`AuthProvider` in `RootShell.jsx`) so `SiteHeader.jsx` shows real logged-in state (Dashboard link + Logout instead of only Login/Register).
2. **Auth Screens (`LoginScreen.jsx`, `RegisterScreen.jsx`):** Replace `setUserRegistered(true)` + `setTimeout` with real `POST /api/auth/login` and `POST /api/auth/register` calls, displaying inline server validation/auth errors and loading states.
3. **Opportunities Pages (`OpportunitiesScreen.jsx`, `OpportunityDetailScreen.jsx`, `LatestOpportunitiesList.jsx`, `pageMetadata.js`):**
   - Fetch filtered opportunities from `/api/opportunities` (or Server Component initial fetch + client filter sync).
   - Update `OpportunityDetailScreen.jsx` to fetch by ID/slug, check auth before booking, and submit `POST /api/bookings`.
   - Remove static-only limitation in `src/app/opportunities/[id]/page.jsx` so newly published coordinator offers resolve properly.
4. **Student Dashboard (`DashboardScreen.jsx` & `src/components/dashboard/*`):**
   - Replace `studentDashboardData.js` hooks with `/api/dashboard/student` and `/api/profile`.
   - Handle empty `acceptedPlacement` gracefully (when a student has pending/rejected bookings but no accepted placement yet!).
   - Fix the missing `cities.*` / `sectors.*` translation key bug in `StudentProfileSection.jsx`, `BookingsHistorySection.jsx`, and `AcceptedPharmacySection.jsx`.
5. **Pharmacy Dashboard (`PharmacyDashboardScreen.jsx` & `src/components/pharmacy/*`):**
   - Replace `pharmacyDashboardData.js` hooks with `/api/pharmacy/dashboard`, `/api/pharmacy/profile`, `/api/opportunities`, and `/api/pharmacy/applications/[id]`.
   - Add optional English fields (or collapsible bilingual section) to `PharmacyAddOfferSection.jsx` and wire delete/edit actions to APIs.
6. **References & Assistant (`ReferencesScreen.jsx`, `AssistantChatPanel.jsx`):**
   - Wire `ReferencesScreen` to `/api/references` (or server query).
   - Update `AssistantChatPanel.jsx` to send recent conversation turns, show `isSampleMode` badge only when `data.isSampleMode === true`, and handle rate-limit (`429`) messages gracefully.
7. Remove or archive obsolete `localStorage` demo stores (`studentDashboardData.js`, `pharmacyDashboardData.js`) once all components are migrated.

### Phase 6: Testing, Verification & Finalization
1. **Unit & Service Tests (`vitest`):**
   - Test Zod validators (`authSchemas`, `opportunitySchemas`, `bookingSchemas`, `assistantSchemas`).
   - Test `DashboardService` countdown date math (before start, mid-training, completed, leap/edge dates, no accepted placement).
   - Test `ApplicationService` seat-limit & duplicate-booking rules and `AssistantService` fallback behavior.
2. **API Integration Tests:**
   - Verify HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `429`) across all route handlers.
   - Verify RLS isolation: Student A cannot view/modify Student B's bookings; Coordinator A cannot accept/reject Coordinator B's applications or delete Coordinator B's offers.
3. **End-to-End Flow Verification (Manual / Browser):**
   - Coordinator registers -> updates pharmacy profile -> publishes new offer -> Student registers -> filters & finds new offer -> books training -> Coordinator sees application & accepts -> seat count decrements -> Student dashboard dynamically displays accepted pharmacy & live countdown -> Drug Assistant answers in AR & EN with mandatory disclaimer.
4. **Security & Production Checklist:**
   - Confirm `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` are never imported in `'use client'` files.
   - Verify `npm run lint`, `npm test`, and `npm run build` pass with zero errors.
   - Update `schema.md` and `README.md` with final setup instructions, and remove `TempAnalysisReport.md` once implementation is complete.
