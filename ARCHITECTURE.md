# PharmaPath Architecture

## System Overview

PharmaPath uses a unified Next.js App Router architecture where frontend screens/components and backend API route handlers live in `src/app/` and share strict TypeScript types and Zod validation schemas.

## Role-Based Flows

- **Student (`student`)**:
  - Registers/logs in via `/auth/register` and `/auth/login`.
  - Browses and filters opportunities at `/opportunities` and `/opportunities/[id]`.
  - Applies for training opportunities and manages profile/bookings at `/dashboard`.
- **Training Coordinator (`coordinator`)**:
  - Registers/logs in via `/auth/register` and `/auth/login`.
  - Redirected to `/pharmacy-dashboard` (and guarded from `/dashboard`).
  - Manages pharmacy profile (`/api/pharmacy/profile` + `/api/profile`), publishes/manages training offers (`/api/opportunities`, `/api/pharmacy/offers`), and reviews student applications (`/api/pharmacy/applications`).

## Database Schema Overview (`src/backend/db/schema.sql`)

- `users`: Stores `id`, `email` (immutable), `password_hash`, `full_name`, `account_type` (`student` | `coordinator` | `admin`), `city`, `preferred_sector`.
- `pharmacy_details`: 1:1 with coordinator `users(id)` storing `pharmacy_name`, `license_number`, `city`, `detailed_address`, `contact_phone`, `contact_email`, `description`.
- `training_opportunities`: Stores bilingual opportunity details (`title_ar`, `title_en`, `detailed_location_ar`, `detailed_location_en`, `schedule_and_hours_ar`, `schedule_and_hours_en`, `program_summary_ar`, `program_summary_en`, `requirements_ar`, `requirements_en`), `sector`, `city`, `shift_type`, `focus_area`, `start_date`, `end_date`, `available_seats`, `total_seats`, `status`.
- `applications`: Student applications linking `student_id` and `opportunity_id` with status tracking.

## Key API Endpoints

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/profile`, `PATCH /api/profile`
- `GET /api/pharmacy/profile`, `PATCH /api/pharmacy/profile`
- `GET /api/opportunities`, `POST /api/opportunities`, `GET /api/opportunities/[id]`, `PATCH /api/opportunities/[id]`, `DELETE /api/opportunities/[id]`
- `GET /api/pharmacy/offers`, `GET /api/pharmacy/applications`, `PATCH /api/pharmacy/applications/[id]`
- `GET /api/bookings`, `POST /api/bookings`, `DELETE /api/bookings/[id]`
