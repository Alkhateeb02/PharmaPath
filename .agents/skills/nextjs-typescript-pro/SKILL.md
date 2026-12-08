---
name: nextjs-typescript-pro
description: Enforces production-grade Next.js App Router architecture and strict TypeScript patterns.
---
# Next.js & TypeScript Standards

## Next.js App Router
- **Server First:** Default to React Server Components (RSC). Add `"use client"` only at the lowest leaf component that requires browser APIs, state, or event handlers.
- **Data Fetching & Caching:** Fetch data directly in Server Components. Use explicit caching/revalidation strategies and avoid client-side `useEffect` data fetching when server fetching works.
- **Mutations:** Use Server Actions with typed result objects (`{ ok: true; data: T } | { ok: false; error: string }`) and validate inputs with Zod.
- **Bundle Discipline:** Avoid importing heavy server-only libraries into Client Components. Use `next/dynamic` for heavy client widgets.

## TypeScript Strictness
- **Zero `any`:** Use `unknown` with type guards or Zod schemas for untrusted data.
- **Type Utilities:** Prefer `satisfies`, discriminated unions, `as const`, and `import type` for type-only imports.
- **Error Handling:** Never swallow errors silently; narrow caught errors safely (`error instanceof Error`).
