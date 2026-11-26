# PharmaPath Backend Security Architecture

This document defines the security policies, implementations, and defensive controls enforced across the PharmaPath backend.

---

## 1. Authentication & Session Management (JWT in Cookies)

### 1.1 Token Storage & Transport
- **Storage Strategy:** JSON Web Tokens (JWT) are stored strictly in server-managed **`HttpOnly` cookies**.
  - **No `localStorage` or `sessionStorage`:** Eliminates token theft via Cross-Site Scripting (XSS).
- **Cookie Attributes:**
  - `HttpOnly: true` (Inaccessible to client-side JavaScript)
  - `Secure: true` (Sent only over HTTPS in production)
  - `SameSite: 'lax'` (CSRF mitigation while allowing standard top-level navigation)
  - `Path: '/'`
  - `Max-Age: 60 * 60 * 24 * 7` (7 days session duration)

### 1.2 Logout & Token Deletion
- **Logout Endpoint:** `POST /api/auth/logout`
- **Behavior:**
  - Explicitly clears the cookie by setting:
    ```javascript
    cookies().set('token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
      expires: new Date(0),
    });
    ```
  - Immediate server-side expiration prevents reuse.

### 1.3 JWT Payload & Signing
- Signed with `HS256` using server secret `process.env.JWT_SECRET`.
- Minimal non-sensitive claims:
  ```json
  {
    "userId": "uuid-here",
    "email": "student@example.com",
    "role": "student",
    "iat": 1740000000,
    "exp": 1740604800
  }
  ```

---

## 2. Password Hashing & Complexity

### 2.1 Hashing Algorithm
- **Algorithm:** `bcryptjs`
- **Salt Rounds:** `12` (work factor 12 provides strong brute-force resistance while keeping server response time responsive).
- **Rule:** Passwords never touch database storage, application logs, or API responses in plaintext.

### 2.2 Complexity Verification
- Validated via regex before hashing:
  ```regex
  ^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).{8,}$
  ```
- **Rules:**
  1. Minimum 8 characters
  2. At least one lowercase letter (`[a-z]`)
  3. At least one uppercase letter (`[A-Z]`)
  4. At least one digit (`[0-9]`)
  5. At least one special character (`[!@#$%^&*...]`)

---

## 3. Authorization (Role-Based Access Control & Ownership)

### 3.1 Roles
- `'student'`
- `'coordinator'`
- `'admin'`

### 3.2 Multi-Layer Enforcement
1. **Role Matching on Login:**
   - If a student tries to log in under the coordinator tab (or vice versa), the backend rejects authentication with a role mismatch error.
2. **Endpoint Middleware / Guards:**
   - `requireAuth()`: Verifies valid JWT cookie.
   - `requireRole('student')`: Enforces student-only operations (submitting application, viewing own bookings, withdrawing pending application).
   - `requireRole('coordinator')`: Enforces coordinator-only operations (publishing training offers, editing pharmacy profile, accepting/rejecting applicants).
3. **Resource Ownership Checks (Object-Level Authorization):**
   - Coordinators can only edit, soft-delete, or review applications for **their own** pharmacy opportunities (`opportunity.coordinatorId === currentUser.userId`).
   - Students can only view and withdraw **their own** bookings (`booking.studentId === currentUser.userId`).
4. **Database Row Level Security (RLS):**
   - Database-level policies enforce that even compromised application code cannot select or modify rows outside the authenticated session scope.

---

## 4. Input Validation & Sanitization

### 4.1 Schema Validation with Zod
- Every incoming HTTP request (`POST`, `PATCH`, `PUT`, `GET` query params) is parsed with a strict Zod schema before entering service layers.
- **`.strict()` mode:** Strips or throws errors on unrecognized extra properties to prevent mass-assignment attacks.
- Enforced rules:
  - String trimming and HTML tag escaping.
  - Email format validation (`z.string().email().toLowerCase()`).
  - Integer bounds (e.g. `availablePositions` between 1 and 50).
  - Business date validation (`startDate >= today + 7 days`, `endDate > startDate + 2 months`).

---

## 5. Rate Limiting (DDoS & Brute-Force Protection)

### 5.1 In-Memory / Redis Sliding Window Limiter
- **Authentication Routes (`/api/auth/login`, `/api/auth/register`):**
  - Limit: **5 requests per minute** per client IP.
  - Prevents credential stuffing, password spray, and automated account spam.
- **Educational Assistant Route (`/api/assistant`):**
  - Limit: **10 requests per minute** per client IP / user.
  - Prevents AI token exhaustion and quota abuse.
- **General API Routes:**
  - Limit: **60 requests per minute** per client IP.
- **Response:**
  - Status: `429 Too Many Requests`
  - Headers: `Retry-After: <seconds>`

---

## 6. SQL Injection & Cross-Site Scripting (XSS)

### 6.1 SQL Injection Defense
- **Zero Raw Query Concatenation:** String interpolation in SQL (`WHERE email = '${email}'`) is strictly forbidden.
- All database operations use **parameterized queries** or Supabase's secure query builder (`.eq()`, `.in()`, `.update()`).

### 6.2 XSS Defense
- **Token Protection:** Storing JWT in `HttpOnly` cookies ensures malicious JavaScript cannot access authentication credentials.
- **Contextual Output Encoding:** React automatically escapes variables in JSX.
- **Sanitization of Rich Text / Multiline Fields:** Textarea fields (e.g., `studentNote`, `programSummary`, `requirements`) are sanitized against script tags and dangerous HTML attributes.
- **Security Headers:**
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
