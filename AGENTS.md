# Project Agent Rules (Next.js + TypeScript)

## Stack & Conventions
- Framework: Next.js (App Router preferred; default to React Server Components)
- Language: TypeScript in strict mode (no `any`, no `@ts-ignore`, explicit return types on exported functions)
- Validation: Validate all external inputs and Server Action payloads with Zod

## Efficiency & Output Rules
- Read only targeted line ranges for files over 150 lines; use search before opening files.
- Keep responses concise: state modified files and verification commands without filler.
- Always run type-checking (`npx tsc --noEmit`) after TypeScript edits.
