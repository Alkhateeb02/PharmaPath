# PharmaPath Backend Work Remaining

**Generated:** 2026-12-01  
**Status:** Analysis of existing backend implementation vs. domain specification

---

## Executive Summary

The PharmaPath backend foundation is well-structured with a clean hexagonal architecture separating domain logic (services) from infrastructure (database, API routes). Most core functionality is implemented using in-memory Maps, with the database layer ready for Supabase integration when environment variables are configured.

**Key gaps identified:**
- Several API routes are missing (pharmacies listing, pharmacy applications list, opportunity search)
- Database persistence is not fully implemented (Supabase integration incomplete)
- Row Level Security (RLS) policies need database-side implementation
- Some service methods exist without corresponding API endpoints

---

## 1. Missing API Routes

### 1.1 `/api/pharmacies` (GET & POST)

**Status:** ❌ Missing  
**Location:** Should be at `src/app/api/pharmacies/route.ts`

**Description:**
- **GET** - List all pharmacies (public endpoint for search/browse)
- **POST** - Create a new pharmacy (if not auto-created from coordinator registration)

**Spec Reference:** BACKEND_CLASSES.md mentions `pharmacies` table but no API route exists for listing/creating external pharmacies.

**Work Required:**
```typescript
// GET /api/pharmacies - Public listing with optional filters
export async function GET(req: NextRequest) {
  // Filter by sector, city, search query
  // Return paginated results
}

// POST /api/pharmacies - Admin/coordinator creates external pharmacy reference
// (Currently pharmacies are auto-created from coordinator registration)
```

---

### 1.2 `/api/pharmacy/applications` (GET)

**Status:** ❌ Missing  
**Exists:** `/api/pharmacy/applications/[id]/route.ts` (PATCH for accepting/rejecting)

**Description:**
List all applications for a coordinator's pharmacy, with optional status filtering.

**Spec Reference:** BACKEND_CLASSES.md line 214: `GET /api/pharmacy/applications` & `PATCH /api/pharmacy/applications/[id]`

**Work Required:**
```typescript
export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth || auth.user.role !== 'coordinator') {
    return errorResponse('Unauthorized', 401);
  }
  
  const statusFilter = req.nextUrl.searchParams.get('status');
  const applications = applicationService.listByCoordinator(
    auth.user.userId, 
    statusFilter ? { status: statusFilter as any } : undefined
  );
  
  return successResponse({ applications }, 200, auth.renewedToken);
}
```

**Implementation Note:** `ApplicationService` needs a `listByCoordinator` method.

---

### 1.3 `/api/pharmacy/offers` (GET)

**Status:** ❌ Missing  
**Description:**
List all training opportunities owned by the authenticated coordinator.

**Spec Reference:** BACKEND_CLASSES.md line 138: `GET /api/pharmacy/offers`

**Work Required:**
```typescript
// Add to src/app/api/pharmacy/offers/route.ts
export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth || auth.user.role !== 'coordinator') {
    return errorResponse('Unauthorized', 401);
  }
  
  const offers = opportunityService.listByCoordinator(auth.user.userId);
  return successResponse({ offers }, 200, auth.renewedToken);
}
```

**Implementation Note:** `OpportunityService` needs a `listByCoordinator` method.

---

### 1.4 `/api/opportunities/search` or Query Parameter Filtering

**Status:** ⚠️ Partially Implemented  
**Location:** `src/app/api/opportunities/route.ts`

**Current Implementation:**
```typescript
// Only filters by sector, city, shiftType - no full-text search
const { searchParams } = new URL(req.url);
const sector = searchParams.get('sector') || undefined;
const city = searchParams.get('city') || undefined;
const shiftType = searchParams.get('shiftType') || undefined;
```

**Missing Features:**
- Full-text search by `title` or `summary` (parameter `q`)
- Filter by `focusArea` (interest)
- Filter by date range (`dateFrom`, `dateTo`)
- Pagination (`page`, `limit`)

**Work Required:** Update `OpportunityService.listActive()` to support these filters.

---

## 2. Service Layer Gaps

### 2.1 `ApplicationService` - Missing Methods

| Required Method | Description | Status |
|----------------|-------------|--------|
| `listByCoordinator(coordinatorId, filter?)` | List applications for coordinator's pharmacy | ❌ Missing |
| `getPendingSeats(opportunityId)` | Get current available seats | ⚠️ Not needed (covered in domain) |

---

### 2.2 `OpportunityService` - Missing Methods

| Required Method | Description | Status |
|----------------|-------------|--------|
| `listByCoordinator(coordinatorId, filter?)` | List opportunities owned by coordinator | ❌ Missing |
| `search(query, filters)` | Full-text search + advanced filters | ⚠️ Partially in listActive |

---

## 3. Database Layer (Supabase) Gaps

### 3.1 `repository.ts` - Incomplete Implementation

**Status:** ⚠️ Partial

**Implemented:**
- ✅ `findUserByEmail`
- ✅ `createUser`
- ✅ `findPharmacyByCoordinatorId`
- ✅ `createPharmacy`
- ✅ `listActiveOpportunities`
- ✅ `acceptApplicationRPC`

**Missing:**
| Method | Endpoint | Purpose |
|--------|----------|---------|
| `getUserById(id)` | Used by `/api/auth/me` | Fetch user profile |
| `createApplication(application)` | Used by `/api/bookings` | Persist booking |
| `getApplication(id)` | Used by `/api/bookings/[id]` | Fetch booking |
| `updateApplication(id, status, ...)` | Used by `/api/pharmacy/applications/[id]` | Update decision |
| `deleteApplication(id, studentId)` | Used by `/api/bookings/[id]` | Withdrawal |
| `listApplicationsByStudent(studentId)` | Used by `/api/bookings` | Student bookings |
| `listApplicationsByCoordinator(coordinatorId)` | Needed for `/api/pharmacy/applications` | Coordinator apps |
| `updateOpportunity(id, updates)` | Used by `/api/opportunities/[id]` | UPDATE endpoint missing |
| `upsertPharmacy(coordinatorId, data)` | Used by pharmacy profile | Update pharmacy |
| `listPharmacies()` | Needed for `/api/pharmacies` | List all pharmacies |

---

### 3.2 Row Level Security (RLS) Policies

**Status:** ❌ Not Implemented

Per SECURITY.md, RLS policies should enforce:
- Students can only read their own bookings
- Coordinators can only modify their own opportunities
- Coordinators can only update their own pharmacy profile

**Work Required:** Database-level PostgreSQL RLS policies that complement API-level checks.

---

## 4. Authentication & Authorization Gaps

### 4.1 Profile Update (`/api/profile`)

**Status:** ❌ Missing

**Spec Reference:** BACKEND_CLASSES.md line 85: `PATCH /api/profile`

**Work Required:**
```typescript
// POST /api/profile or PATCH /api/profile
// Update fullName, city, preferredSector (email immutable)
```

---

### 4.2 Password Change Endpoint

**Status:** ❌ Not Specified

**Consideration:** Should add endpoint for password change in profile settings.

---

## 5. Integration Points Needing Database Persistence

### 5.1 Current In-Memory Only Operations

| Service | Methods Using In-Memory Maps |
|---------|------------------------------|
| `AuthService` | register, login, getUserByEmail, getUserById, getPharmacyByCoordinatorId |
| `OpportunityService` | create, getById, listActive, softDelete, decrementSeats, incrementSeats |
| `ApplicationService` | apply, decide, withdraw, listByStudent, listByOpportunity |
| `PharmacyService` | getByCoordinatorId, updateProfile |

**Impact:** All operations work for development/testing but would lose data on server restart. Production needs Supabase integration.

---

## 6. Validation Layer Enhancements

### 6.1 Additional Validations Needed

| Endpoint | Missing Validation |
|----------|-------------------|
| Password Strength | Already implemented |
| Date Validation | ✅ Already implemented (start >= today+7, end > start+2mo) |
| Seat Management | ✅ Already implemented |
| Role Enforcement | ✅ Already implemented |

---

## 7. Rate Limiting Configuration

**Status:** ✅ Implemented

**Endpoints with Rate Limiting:**
- `/api/auth/login` - 5 req/min per IP
- `/api/auth/register` - 5 req/min per IP  
- `/api/assistant` - 10 req/min per IP

**Recommendation:** Add rate limiting to `/api/bookings` and `/api/pharmacy/applications` to prevent abuse.

---

## 8. Security Enhancements Needed

### 8.1 Refresh Token Blacklist on Logout

**Status:** ⚠️ Partial

**Current Implementation:** Sets `maxAge: 0` to expire cookie, but refresh token could still be used if stolen before expiration.

**Recommended:** Implement token revocation store (Redis/Database) for immediate invalid.

### 8.2 CSRF Protection

**Status:** ⚠️ Relies on SameSite=Lax

**Consideration:** For additional protection, implement CSRF tokens for state-changing operations.

---

## 9. Summary of Required Work

### High Priority (Blocking Production)

| Task | File | Effort |
|------|------|--------|
| Implement `GET /api/pharmacy/applications` | `src/app/api/pharmacy/applications/route.ts` | Low |
| Implement `GET /api/pharmacy/offers` | `src/app/api/pharmacy/offers/route.ts` | Low |
| Add `POST /api/pharmacies` (if needed) | `src/app/api/pharmacies/route.ts` | Medium |
| Implement `listByCoordinator` in services | `ApplicationService`, `OpportunityService` | Low |
| Add full-text search to opportunities listing | `opportunity.validators.ts`, `OpportunityService` | Medium |
| Implement DB repository methods | `src/backend/db/repository.ts` | Medium |

### Medium Priority

| Task | File | Effort |
|------|------|--------|
| Implement RLS policies in Supabase | Database | Medium |
| Complete profile update endpoint | `src/app/api/profile` | Low |
| Add rate limiting to bookings endpoints | `rateLimiter.ts` | Low |
| Add refresh token blacklist | JWT module | Medium |

### Low Priority (Enhancements)

| Task | File | Effort |
|------|------|--------|
| Password change endpoint | New | Low |
| CSRF tokens | Middleware | Medium |
| API documentation | docs/ | Medium |

---

## 10. Architecture Notes

### Current Architecture
```
┌─────────────────────────────────────────────────────────────┐
│                    API Routes (Next.js App Router)         │
│  src/app/api/auth/*, src/app/api/bookings/*, etc.          │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    Service Layer                           │
│  AuthService, OpportunityService, ApplicationService,      │
│  PharmacyService, DrugAssistantService                     │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    Database Layer                            │
│  Supabase Client (admin & anon)                              │
│  repository.ts - Maps entities to database tables          │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    Security Layer                            │
│  JWT (access/refresh), bcrypt, rate limiter, validators    │
└─────────────────────────────────────────────────────────────┘
```

### Data Models Summary

| Entity | Table | Primary Key | Owner |
|--------|-------|-------------|-------|
| User | `profiles` + `auth.users` | `id` (UUID) | N/A |
| PharmacyDetails | `pharmacies` | `id` (UUID) | `coordinatorId` |
| TrainingOpportunity | `training_opportunities` | `id` (UUID) | `coordinatorId` |
| Application | `applications` | `id` (UUID) | `studentId` |
| DrugReference | (Not yet in DB) | `id` (string) | Curated |

---

## 11. Quick Reference: Existing Files

### Backend Services
- `src/backend/services/auth.service.ts`
- `src/backend/services/opportunity.service.ts`
- `src/backend/services/application.service.ts`
- `src/backend/services/pharmacy.service.ts`
- `src/backend/services/drugAssistant.service.ts`

### Security
- `src/backend/security/password.ts`
- `src/backend/security/jwt.ts`
- `src/backend/security/rateLimiter.ts`

### Database
- `src/backend/db/client.ts`
- `src/backend/db/repository.ts`

### Validators
- `src/backend/validators/auth.validators.ts`
- `src/backend/validators/opportunity.validators.ts`
- `src/backend/validators/application.validators.ts`
- `src/backend/validators/pharmacy.validators.ts`
- `src/backend/validators/assistant.validators.ts`

### API Routes (Implemented)
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/register/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/api/auth/me/route.ts`
- `src/app/api/auth/refresh/route.ts`
- `src/app/api/opportunities/route.ts`
- `src/app/api/opportunities/[id]/route.ts`
- `src/app/api/bookings/route.ts`
- `src/app/api/bookings/[id]/route.ts`
- `src/app/api/pharmacy/profile/route.ts`
- `src/app/api/pharmacy/applications/[id]/route.ts`
- `src/app/api/assistant/route.ts`

### API Routes (Missing)
- `src/app/api/pharmacies/route.ts`
- `src/app/api/pharmacy/applications/route.ts`
- `src/app/api/pharmacy/offers/route.ts`
- `src/app/api/profile/route.ts`

---

## 12. Test Coverage Status

### Unit Tests
- ✅ `src/backend/__tests__/backend.test.ts` - Service layer tests
- ✅ `src/backend/__tests__/api.test.ts` - API route integration tests

### Gaps
- Password reset flow tests
- Token expiry/renewal tests
- Rate limiting edge cases
- Database integration tests (require Supabase connection)

---

## 13. Data Seed Files (For Development)

- `src/data/opportunitiesSample.js`
- `src/data/studentDashboardData.js`
- `src/data/pharmacyDashboardData.js`
- `src/data/referencesSample.js`

---

## 14. Recommendations

1. **Complete API surface** - Implement missing routes before deploying
2. **Database integration** - Migrate from in-memory Maps to Supabase
3. **RLS policies** - Database-level security as defense-in-depth
4. **Documentation** - Add OpenAPI/Swagger docs for frontend team
5. **Error handling** - Standardize error response format across all endpoints

---

*Document based on analysis of src/backend/*, src/app/api/*, and BACKEND_CLASSES.md*