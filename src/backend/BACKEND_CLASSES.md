# PharmaPath — Backend Classes & Domain Design Record

> **Status:** Active Discussion & Living Specification  
> **Location:** `src/backend/`  
> **Rule:** Frontend files remain untouched until explicitly instructed. Every class, property, method, business rule, DB mapping, and API endpoint agreed upon during discussion is recorded here.

---

## 1. Discussion Log

| Date | Topic | Summary / Decisions |
| :--- | :--- | :--- |
| 2026-11-26 | Record initialized | Created living documentation file in `src/backend/BACKEND_CLASSES.md` to track all backend classes, methods, relationships, and decisions during design discussion. |
| 2026-11-26 | `User` class defined | Confirmed single unified `User` class for both roles (`student` and `coordinator`). Both share the exact fields from the Create Account screen; `accountType` is the sole differentiating property on `User`. |
| 2026-11-26 | `User` rules finalized | Locked login role enforcement, read-only email post-registration, strong password policy (8+ chars with upper, lower, digit, special char) + `confirmPassword`, and logged deferred frontend UI updates (confirm password + eye toggle). |
| 2026-11-26 | `TrainingOpportunity` info received | Documented `TrainingOpportunity` class from the Publish New Training Offer screen (`title`, `sector`, `city`, `locationDetail`, `availablePositions`, `workingHours`, `interest`, `schedule`, `availableFrom`, `availableTo`, `summary`, `requirements`) plus coordinator ownership & lifecycle rules for discussion. |
| 2026-11-26 | `TrainingOpportunity` rules finalized | Locked atomic seat decrement/restore on accept/reject/withdraw, single-language fallback to both `ar`/`en`, soft delete (`isActive = false`), `availableFrom >= today + 7 days`, and `availableTo >= availableFrom + 2 months`. |
| 2026-11-26 | Embedded / derived views clarified | Confirmed that **Training Countdown** and **Accepted Pharmacy / Facility details** (location, schedule, coordinator contact) are **not** separate classes—they are part of / computed directly from `TrainingOpportunity`. |
| 2026-11-26 | `PharmacyDetails` separated | Confirmed **Pharmacy Details** is its own separate class (`PharmacyDetails`) owned 1:1 by a `coordinator` `User` and linked to `TrainingOpportunity`. |
| 2026-11-26 | `PharmacyDetails` rules finalized | Auto-created on coordinator signup, `licenseNumber` optional & coordinator-editable, and `email` synced to coordinator `User.email` (immutable). |
| 2026-11-26 | `Application` (`Booking`) drafted | Drafted unified `Application` class linking `User` (`student`) and `TrainingOpportunity` to serve both Student Booking History and Coordinator Applications. |
| 2026-11-26 | `Application` rules finalized | Locked multiple pending with auto-cancel on accept, re-apply allowed after reject/withdraw, withdraw pending-only, required applicant fields (`university`, `academicYear`, `phone`, `studentNote`), and final coordinator decision. |

---

## 2. Agreed Domain Entities & Class Index

| Class Name | Responsibility | File Path (Planned) | Status |
| :--- | :--- | :--- | :--- |
| `User` | Represents an authenticated platform user (`student` or `coordinator`), shared registration/profile identity, and role checks | `src/backend/models/User.js` (and `UserService` / `AuthService`) | Agreed |
| `TrainingOpportunity` | Represents a pharmaceutical field training placement published by a coordinator across one of the 4 sectors | `src/backend/models/TrainingOpportunity.js` (and `OpportunityService`) | Agreed |
| `PharmacyDetails` | Represents the pharmacy/facility entity owned by a coordinator (`pharmacyName`, `coordinatorName`, `licenseNumber`, contact info, city, sector) | `src/backend/models/PharmacyDetails.js` (and `PharmacyService`) | Agreed |
| `Application` | Represents a student's training booking/application for an opportunity and the coordinator's accept/reject lifecycle | `src/backend/models/Application.js` (and `ApplicationService`) | Agreed |

---

## 3. Class Specifications

### `User`
- **Role / Responsibility:** Unified user account entity shared by both **Pharmacy Students** and **Training Coordinators**. Both account types have identical base attributes; `accountType` is the sole differentiating field separating a student from a coordinator.
- **Database Table(s):** `auth.users` (Supabase Auth for credentials/password) + `public.profiles` (application user record, `id` FK -> `auth.users.id`).
- **Properties / Fields (from Registration & Account Model):**
  - `id`: `uuid` — Primary key (matches `auth.users.id`)
  - `accountType`: `'student' | 'coordinator'` — Sole differentiating attribute separating student vs. coordinator (`role` column in DB)
  - `fullName`: `string` — User's full name (`full_name` in DB)
  - `email`: `string` — Unique email address (`email` in DB / `auth.users.email`)
  - `city`: `'amman' | 'irbid' | 'zarqa' | 'salt' | 'aqaba' | 'madaba'` — Selected city (`city` in DB)
  - `preferredSector`: `'community' | 'hospital' | 'company' | 'factory'` — Selected pharmaceutical sector (`preferred_sector` in DB)
  - `password`: `string` *(input-only on register/login; hashed & stored only by Auth provider, never persisted in `profiles` or returned in DTOs)*
  - `createdAt`: `timestamptz` — Account creation / registration date (`created_at` in DB)
  - `updatedAt`: `timestamptz` — Last profile update timestamp (`updated_at` in DB)
- **Role Differentiation Behavior (`accountType`):**
  - `student` -> Redirects to `/dashboard`, permitted to browse/apply/book training opportunities and manage own bookings.
  - `coordinator` -> Redirects to `/pharmacy-dashboard`, permitted to manage pharmacy/facility profile, publish/delete training opportunities, and accept/reject student applications.
- **Proposed Methods (for discussion):**
  - `isStudent(): boolean` — Returns `this.accountType === 'student'`
  - `isCoordinator(): boolean` — Returns `this.accountType === 'coordinator'`
  - `getDashboardPath(): string` — Returns `'/pharmacy-dashboard'` if coordinator, else `'/dashboard'`
  - `toPublicJSON(): object` — Serializes safe user fields (`id`, `accountType`, `fullName`, `email`, `city`, `preferredSector`, `createdAt`) without sensitive data
  - *(Service-level methods on `AuthService` / `UserService`)*:
    - `register({ accountType, fullName, email, city, preferredSector, password, confirmPassword })` — Validates all fields, password complexity, and `password === confirmPassword`; creates auth user + `profiles` row
    - `login({ email, password, accountType })` — Authenticates credentials and **enforces** that `user.accountType === accountType` (returns `403` role-mismatch error if mismatched)
    - `logout()` — Ends active session
    - `getCurrentUser()` — Returns hydrated `User` instance from session cookie
    - `updateProfile(userId, { fullName, city, preferredSector })` — Updates editable fields only (`email` and `accountType` are immutable post-registration)
- **Validation & Business Rules:**
  - `accountType` must be `'student'` or `'coordinator'`.
  - `fullName` is required (trimmed, non-empty).
  - `email` is required, valid email format, normalized to lowercase, unique, and **read-only after registration**.
  - `city` must match allowed `CITIES` enum (`amman`, `irbid`, `zarqa`, `salt`, `aqaba`, `madaba`).
  - `preferredSector` must match allowed `SECTORS` enum (`community`, `hospital`, `company`, `factory`).
  - `password` is required on signup/login; on signup must be **at least 8 characters** and include:
    - at least 1 lowercase letter (`a-z`)
    - at least 1 uppercase letter (`A-Z`)
    - at least 1 digit (`0-9`)
    - at least 1 special character (`!@#$%^&*...` / `[^A-Za-z0-9]`)
  - `confirmPassword` is required on registration and must strictly equal `password`.
  - On login, the selected `accountType` must match the stored `accountType` in the database.
- **API Endpoints Served:**
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `GET /api/auth/me`
  - `GET /api/profile`
  - `PATCH /api/profile`

### `TrainingOpportunity`
- **Role / Responsibility:** Represents a pharmacy field-training offer published by a `coordinator` (linked to their pharmacy/facility) and searchable/bookable by `student` users.
- **Database Table(s):** `public.training_opportunities` (linked via `coordinator_id` -> `public.profiles(id)` and/or `organization_id` -> `public.organizations(id)`).
- **Properties / Fields (from "Publish New Training Offer" form + card display):**
  - `id`: `uuid` — Primary key (plus optional `slug` for readable/seeded IDs like `opp-community-amman-01`)
  - `coordinatorId` / `organizationId`: `uuid` — Owner coordinator / pharmacy reference
  - `title` (`title_ar`, `title_en`): `string` — Opportunity Title *(required)*
  - `sector`: `'community' | 'hospital' | 'company' | 'factory'` — Training sector
  - `city`: `'amman' | 'irbid' | 'zarqa' | 'salt' | 'aqaba' | 'madaba'` — City
  - `locationDetail` (`location_detail_ar`, `location_detail_en`): `string` — Detailed Location *(required)*
  - `availablePositions`: `integer` — Available Seats (form range `1..50`, `>= 0` in DB as seats get filled)
  - `workingHours`: `'morning' | 'evening' | 'flexible'` — Shift Type
  - `interest`: `'counseling' | 'clinical' | 'regulatory' | 'quality' | 'compounding'` — Focus Area
  - `schedule` (`schedule_ar`, `schedule_en`): `string` — Schedule & Hours *(required)*
  - `availableFrom`: `date` — Start Date *(required)*
  - `availableTo`: `date` — End Date *(required)*
  - `summary` (`summary_ar`, `summary_en`): `string` — Program Summary *(required)*
  - `requirements` (`requirements_ar`, `requirements_en`): `string[]` — Parsed line-by-line from textarea (`Requirements (one per line)`)
  - `organizationName`, `coordinatorName`, `contactEmail`, `contactPhone` — Attached from the publishing Pharmacy/Coordinator profile
  - `isActive`: `boolean` — Whether offer is open/visible to students (default `true`; set to `false` on soft delete)
  - `deletedAt`: `timestamptz | null` — Timestamp when soft-deleted (default `null`)
  - `createdAt`, `updatedAt`: `timestamptz`
- **Relationships:**
  - Belongs to 1 Coordinator (`User` with `accountType === 'coordinator'`) / Pharmacy Organization.
  - Has many Student Applications / Bookings (`Application` / `Booking`).
- **Proposed Methods (Entity & `OpportunityService`):**
  - `hasAvailableSeats(): boolean` — Returns `this.isActive && this.availablePositions > 0`
  - `matchesDateRange(from, to): boolean` — Checks overlap with filter date window
  - `getTrainingCountdown(acceptedAt, today?): object` — Computes `{ totalDays, completedDays, remainingDays, progressPercent, startDate, endDate, bookingConfirmedDate }` directly from `availableFrom` and `availableTo` (no separate Countdown class needed)
  - `toCardDTO(lang)` / `toBilingualDTO()` — Formats `{ id, sector, city, availablePositions, workingHours, availableDates: { from, to }, interest, title, organization, locationDetail, schedule, requirements, summary, contact }` matching student cards (also serves the Student Dashboard "Accepted Pharmacy" card)
  - `list(filters)` — Filter active offers (`isActive = true`) by `q`, `sector`, `city`, `workingHours`, `interest`, `dateFrom`, `dateTo`
  - `getById(idOrSlug)` — Fetch single opportunity + related same-sector active opportunities
  - `create(coordinatorId, input)` — Coordinator-only creation with full date, seat, and single-language fallback rules
  - `update(id, coordinatorId, patch)` — Owner-verified update
  - `softDelete(id, coordinatorId)` — Owner-verified soft delete (`isActive = false`, `deletedAt = now()`) preserving existing student booking history
- **Validation & Business Rules:**
  - Only authenticated users with `accountType === 'coordinator'` can create, edit, or soft-delete opportunities (and only their own).
  - `title`, `locationDetail`, `schedule`, `summary` are required and trimmed.
  - **Single-language fallback:** When the form submits one text value (e.g., `title`, `locationDetail`, `schedule`, `summary`, `requirements`), store it as fallback for both `ar` and `en` (while optionally accepting explicit `En`/`Ar` variants).
  - `availablePositions` must be an integer `>= 1` on creation (max `50` in current form).
  - **Atomic Seat Management:** Accepting a student application decrements `availablePositions` by `1` (blocking booking/acceptance if `availablePositions === 0`); rejecting or withdrawing a previously accepted student increments `availablePositions` by `1`.
  - **Start Date Rule:** `availableFrom` must be at least **1 week in the future** (`availableFrom >= today + 7 days`).
  - **End Date Rule:** `availableTo` must be **more than 2 months after `availableFrom`** (`availableTo > addMonths(availableFrom, 2)` — clarify inclusive `>= 2 months` vs strictly `> 2 months`; using calendar months).
  - **Soft Delete:** Deleting an opportunity sets `isActive = false` and `deletedAt = now()` so historical student bookings and coordinator audit trails remain intact.
  - `requirements` splits newline-separated input, trims each line, and drops empty lines.
- **API Endpoints Served:**
  - `GET /api/opportunities` (public search & filter)
  - `GET /api/opportunities/[id]` (public detail + related)
  - `POST /api/opportunities` (coordinator only)
  - `PATCH /api/opportunities/[id]` (owning coordinator only)
  - `DELETE /api/opportunities/[id]` (owning coordinator only)
  - `GET /api/pharmacy/offers` (owning coordinator's published offers)

### `PharmacyDetails`
- **Role / Responsibility:** Represents the registered pharmaceutical training facility (community pharmacy, hospital, pharma company, or factory) managed by a `coordinator` user on `/pharmacy-dashboard` (`PharmacyProfileSection.jsx`), and linked as the parent entity of `TrainingOpportunity` offers.
- **Database Table(s):** `public.pharmacies` (linked 1:1 via `coordinator_id` -> `public.profiles(id)` where `role = 'coordinator'`).
- **Properties / Fields (from `PharmacyProfileSection.jsx` & `INITIAL_PHARMACY_PROFILE`):**
  - `id`: `uuid` — Primary key
  - `coordinatorId`: `uuid` — Unique FK -> `User.id` (`accountType === 'coordinator'`)
  - `pharmacyName` (`pharmacy_name_ar`, `pharmacy_name_en`): `string` — Pharmacy / Facility Name *(required)*
  - `coordinatorName` (`coordinator_name_ar`, `coordinator_name_en`): `string` — Training Coordinator display name *(required)*
  - `email`: `string` — Facility/contact email *(auto-synced with coordinator `User.email`; **read-only / immutable** after registration)*
  - `phone`: `string | null` — Facility/contact phone *(required when editing/publishing; nullable on initial auto-created row)*
  - `city`: `'amman' | 'irbid' | 'zarqa' | 'salt' | 'aqaba' | 'madaba'` — Facility city
  - `sector`: `'community' | 'hospital' | 'company' | 'factory'` — Facility sector
  - `licenseNumber`: `string | null` — Optional regulatory/training license number (e.g., `JFDA-TRN-2025-041`), editable by coordinator
  - `createdAt`, `updatedAt`: `timestamptz`
- **Relationships:**
  - Owned 1:1 by 1 Coordinator (`User` where `accountType === 'coordinator'`).
  - Has many `TrainingOpportunity` records (`TrainingOpportunity.pharmacyId` -> `PharmacyDetails.id`).
- **Proposed Methods (Entity & `PharmacyService`):**
  - `toProfileDTO()` — Formats `{ pharmacyName, pharmacyNameEn, coordinatorName, coordinatorNameEn, email, phone, city, sector, licenseNumber }` matching `PharmacyProfileSection`
  - `toOpportunityContactDTO()` — Supplies `{ organization, contact: { coordinator, email, phone } }` when creating/rendering `TrainingOpportunity`
  - `createInitialForCoordinator(user)` — Auto-creates initial `PharmacyDetails` row during coordinator registration seeded with `user.fullName`, `user.email`, `user.city`, `user.preferredSector`
  - `getByCoordinatorId(coordinatorId)` — Fetches the coordinator's facility profile
  - `updateByCoordinatorId(coordinatorId, input)` — Coordinator-only update of facility details (`pharmacyName`, `coordinatorName`, `phone`, `city`, `sector`, `licenseNumber`; `email` rejected/ignored as immutable)
- **Validation & Business Rules:**
  - Only authenticated users with `accountType === 'coordinator'` can read/update their own `PharmacyDetails`.
  - Auto-created on coordinator signup (`createInitialForCoordinator`).
  - `email` is identical to coordinator `User.email` and **immutable after registration**.
  - `licenseNumber` is optional and editable by the coordinator.
  - `pharmacyName`, `coordinatorName`, `phone` are required and trimmed on profile update; `city` and `sector` must match allowed enums.
  - Single-language fallback: if edited from the single-input modal, store submitted text for both `_ar` and `_en` (unless bilingual fields are supplied).
- **API Endpoints Served:**
  - `GET /api/pharmacy/profile`
  - `PATCH /api/pharmacy/profile`

### `Application` (Booking)
- **Role / Responsibility:** Unified booking/application record linking a `student` `User` to a `TrainingOpportunity` (and its `PharmacyDetails`), powering both the Student Dashboard (`BookingsHistorySection`, `AcceptedPharmacySection`, `TrainingCountdownSection`) and the Pharmacy Dashboard (`PharmacyApplicationsSection`).
- **Database Table(s):** `public.applications` (FKs: `student_id` -> `public.profiles(id)`, `opportunity_id` -> `public.training_opportunities(id)`, `pharmacy_id` -> `public.pharmacies(id)`).
- **Properties / Fields:**
  - `id`: `uuid` — Primary key
  - `studentId`: `uuid` — FK -> `User.id` (`accountType === 'student'`)
  - `opportunityId`: `uuid` — FK -> `TrainingOpportunity.id`
  - `pharmacyId`: `uuid` — FK -> `PharmacyDetails.id` (derived from `TrainingOpportunity`)
  - `status`: `'pending' | 'accepted' | 'rejected' | 'withdrawn'` — Current workflow state
  - `preferredShift`: `'morning' | 'evening' | 'flexible'` — Student's preferred shift (defaults to opportunity's `workingHours`)
  - `studentUniversity`: `string` — Required academic university (collected at booking)
  - `studentAcademicYear`: `string` — Required academic year (collected at booking)
  - `studentPhone`: `string` — Required contact phone (collected at booking)
  - `studentNote`: `string` — Required student note/motivation on application (collected at booking)
  - `decisionNote` (`decision_note_ar`, `decision_note_en`): `string | null` — Coordinator/system status note shown in Student Booking History
  - `appliedAt`: `timestamptz` — Submission timestamp
  - `decidedAt`: `timestamptz | null` — Acceptance/rejection timestamp (used as `bookingConfirmedDate` in countdown)
  - `decidedBy`: `uuid | null` — FK -> Coordinator `User.id`
- **Relationships:**
  - Belongs to 1 `User` (`student`), 1 `TrainingOpportunity`, and 1 `PharmacyDetails`.
  - Partial unique index on `(studentId, opportunityId) WHERE status IN ('pending', 'accepted')` — prevents duplicate active bookings while allowing `rejected` or `withdrawn` students to re-apply.
- **Validation & Business Rules:**
  - **Multiple Pending + Auto-Cancel:** A student can hold multiple `pending` applications simultaneously. When one application is `accepted`, all other `pending` applications for that student are automatically cancelled (`withdrawn`).
  - **Re-applying Allowed:** Students whose application was `rejected` or `withdrawn` can submit a new application for the same opportunity.
  - **Withdrawal Rule:** Students can withdraw **only `pending`** applications (cannot withdraw once `accepted` or `rejected`).
  - **Required Applicant Info:** `studentUniversity`, `studentAcademicYear`, `studentPhone`, and `studentNote` are all required on `POST /api/bookings`.
  - **Final Decision:** Coordinator `accept` / `reject` decisions are **final once decided** (`pending` -> `accepted` or `rejected` only; no reversal). Accepting decrements `TrainingOpportunity.availablePositions` by `1` atomically.
- **Proposed Methods (Entity & `ApplicationService`):**
  - `canBeWithdrawn(): boolean` — True while `status` is `'pending'` or `'accepted'` (if student withdrawal is enabled)
  - `toStudentBookingDTO(lang)` — Maps joined opportunity + pharmacy + status/note for `BookingsHistorySection`
  - `toCoordinatorApplicationDTO(lang)` — Maps joined student + opportunity title + shift + contact + status for `PharmacyApplicationsSection`
  - `book(studentId, opportunityId, payload)` — Validates student role, active opportunity, `availablePositions > 0`, no duplicate booking; inserts `'pending'`
  - `listForStudent(studentId, statusFilter?)` — Returns student's bookings
  - `withdraw(applicationId, studentId)` — Cancels booking (restores `+1` seat atomically if previously `'accepted'`)
  - `listForCoordinator(coordinatorId, statusFilter?)` — Returns applications for coordinator's pharmacy opportunities
  - `decide(applicationId, coordinatorId, decision, note?)` — Transactional RPC updating `status` (`accepted` / `rejected`) and atomically adjusting `TrainingOpportunity.availablePositions`
- **API Endpoints Served:**
  - `GET /api/bookings` & `POST /api/bookings` (student)
  - `DELETE /api/bookings/[id]` (student withdraw)
  - `GET /api/dashboard/student` (student aggregated view + countdown)
  - `GET /api/pharmacy/applications` & `PATCH /api/pharmacy/applications/[id]` (coordinator)
  - `GET /api/pharmacy/dashboard` (coordinator aggregated view)

### `DrugReference`
- **Purpose:** Curated catalog of official drug information and clinical pharmacy references.
- **Properties / Fields:**
  - `id`: `string` — Slug identifier (e.g. `ref-jfda`, `ref-dailymed`, `ref-who-eml`, `ref-medlineplus`, `ref-lactmed`, `ref-pubmed`)
  - `category` (`category_ar`, `category_en`): `string` — e.g., "Regulatory Authorities", "Drug Monographs & Labeling"
  - `title` (`title_ar`, `title_en`): `string` — Official source title
  - `organization`: `string` — Authoritative body (e.g. "JFDA · Jordan", "NLM / NIH", "WHO")
  - `url`: `string` — Official verified destination URL
  - `whenToUse` (`when_to_use_ar`, `when_to_use_en`): `string` — Clinical and educational guidance for pharmacy students
  - `isActive`: `boolean` — Visible in reference library (default `true`)
  - `displayOrder`: `integer` — Sort order in the UI
- **Relationships:**
  - Independent catalog; referenced by `DrugAssistant` when citing evidence.
- **Validation & Business Rules:**
  - Curated official external links only (no unverified file uploads or unmonitored blog posts).
  - Public read access for students, coordinators, and guests.
- **Proposed Methods (Entity & `DrugReferenceService`):**
  - `listAll(activeOnly = true): DrugReference[]`
  - `getById(id: string): DrugReference | null`
- **API Endpoints Served:**
  - `GET /api/references` (public list of verified references)

### `DrugAssistant` & `DrugAssistantService`
- **Purpose:** Academic AI educational assistant for pharmacy students, powered by Gemini with fallback to verified pharmacological knowledge.
- **Properties / Types:**
  - `AssistantMessage`: `{ role: 'user' | 'assistant' | 'system', content: string, timestamp: Date }`
  - `AssistantReplyDTO`:
    - `reply`: `{ ar: string, en: string } | string`
    - `references`: Array<{ title: string, url: string }>
    - `disclaimer`: `{ ar: string, en: string }` (mandatory educational disclaimer)
    - `engine`: `'gemini-ai' | 'knowledge-base-fallback'`
- **Validation & Business Rules:**
  - **Academic Scope:** Answers mechanisms of action, pharmacokinetics, drug interactions, contraindications, and pharmacology concepts.
  - **Strict Safety Filter:** Explicitly prohibits prescribing or patient-specific dosing regimens. Automatically advises consulting a licensed clinician and official monograph.
  - **Mandatory Disclaimer:** Attached to every response in Arabic and English.
  - **AI Engine with Fallback:** Uses Gemini (`@google/genai`) via `GEMINI_API_KEY`. If the key is absent, rate-limited, or network fails, automatically falls back to the curated knowledge base without crashing.
  - **Rate Limiting:** Protects backend endpoints (e.g. 10 requests/minute per client).
- **Proposed Methods (Service):**
  - `ask(prompt: string, history?: AssistantMessage[]): Promise<AssistantReplyDTO>`
  - `checkSafetyGuardrails(prompt: string): { isSafe: boolean; warning?: string }`
  - `queryFallbackKB(prompt: string): AssistantReplyDTO | null`
- **API Endpoints Served:**
  - `POST /api/assistant` (ask educational question, returns AI or fallback reply + references + mandatory disclaimer)

---

## 4. Future Frontend Changes (Deferred — Do Not Touch Yet)

> Recorded per instruction so these UI updates are applied only when we move to frontend wiring:
- **Register Screen (`RegisterScreen.jsx`):**
  - Add a **Confirm Password** field (`confirmPassword`) below Password and validate it matches the first password field.
  - Add an **eye icon** toggle (show/hide password) on both Password and Confirm Password fields.
- **Login Screen (`LoginScreen.jsx`):**
  - Add an **eye icon** toggle (show/hide password) on the Password field.
- **Any Future Password Input:** Always include the show/hide eye icon toggle.
- **Student Profile Edit Modal (`StudentProfileSection.jsx`):** Make the `email` input read-only/disabled since email is immutable after registration.
- **Publish New Training Offer Modal (`PharmacyAddOfferSection.jsx`):**
  - Fix `INITIAL_FORM.scheduleAr` so default placeholder/value respects active language (`ar` vs `en`).
  - Set dynamic `min` attributes / inline helper validation on Start Date (`>= today + 7 days`) and End Date (`> startDate + 2 months`).
- **Pharmacy Profile Edit Modal (`PharmacyProfileSection.jsx`):**
  - Make the `email` input read-only/disabled (immutable, same as coordinator `User.email`).
  - Add an optional `licenseNumber` input field so coordinators can add/edit their license number.
- **Opportunity Detail Booking (`OpportunityDetailScreen.jsx`):**
  - Replace one-click booking with a booking form/modal collecting the required `studentUniversity`, `studentAcademicYear`, `studentPhone`, and `studentNote` fields before submitting `POST /api/bookings`.

---

## 5. Open Questions & Decisions Queue

- **`User` class:** Agreed and locked.
- **`TrainingOpportunity` class:** Agreed and locked.
- **`PharmacyDetails` class:** Agreed and locked.
- **`Application` (`Booking`) class:** Agreed and locked.
- **`DrugReference` class:** Agreed and locked.
- **`DrugAssistant` service:** Agreed and locked.
- **All backend domain classes are now finalized and locked!**
