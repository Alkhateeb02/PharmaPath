# PharmaPath

PharmaPath is a bilingual (Arabic / English) pharmacy training and placement platform built with Next.js App Router, TypeScript, Tailwind CSS, and PostgreSQL. It connects pharmacy students with training coordinators across community pharmacies, hospitals, pharmaceutical companies, and factories.

## Tech Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript (strict mode) & React
- **Styling:** Tailwind CSS
- **Localization:** `i18next` / `react-i18next` (`ar` and `en`)
- **Validation:** Zod
- **Database:** PostgreSQL (`pg`) with SQL schema & seed scripts

## Folder Structure

```text
src/
├── app/                  # Next.js App Router pages and API route handlers
│   ├── api/              # REST API routes (auth, profile, opportunities, bookings, pharmacy, assistant)
│   ├── auth/             # Login & registration pages
│   ├── dashboard/        # Student dashboard
│   ├── pharmacy-dashboard/ # Training coordinator / pharmacy portal
│   └── opportunities/    # Public training opportunities listing & detail pages
├── backend/              # Backend services, validators, security, and DB layer
│   ├── db/               # PostgreSQL client, repository, schema.sql, seed.sql
│   ├── security/         # JWT, password hashing, rate limiting
│   ├── services/         # Domain services (auth, opportunity, application, pharmacy, assistant)
│   └── validators/       # Zod request validation schemas
├── components/           # Reusable UI, layout, dashboard, pharmacy, and opportunity components
├── context/              # Theme, Language, and Assistant contexts
├── hooks/                # Custom React hooks (useOpportunities, useStudentData)
├── locales/              # Translation files (en/common.json, ar/common.json)
└── screens/              # Page-level screen components
```

## Prerequisites

- Node.js 20+
- PostgreSQL 14+ (or Docker)

## Environment Variables

Create `.env.local` in the project root with your database and auth configuration:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/pharmapath
JWT_SECRET=your-secret-key
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
ALLOWED_ORIGINS=http://localhost:3000
NEXT_PUBLIC_CHATBOT_API_URL=http://localhost:8000
```

## Database Setup

Run the schema and seed scripts against your PostgreSQL database:

```bash
psql "$DATABASE_URL" -f src/backend/db/schema.sql
psql "$DATABASE_URL" -f src/backend/db/seed.sql
```

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Running the FastAPI Chatbot Service

```bash
cd chatbot
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

## Type-Checking & Build

```bash
npx tsc --noEmit
npm run build
```
