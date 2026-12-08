---
name: prompt-optimizer
description: Refines vague requests into structured, low-ambiguity specifications before writing code. Invoke with /prompt-optimizer.
---
# Prompt Optimization Workflow

When invoked via `/prompt-optimizer` or when a request is ambiguous, rewrite the task into these 4 blocks and confirm before modifying files:

1. **Goal:** One-sentence technical outcome.
2. **Target Scope:** Exact files/directories to create or modify, plus files explicitly out of scope.
3. **Stack & Constraints:** RSC vs. Client Component boundaries, TypeScript strictness, and existing dependencies from `package.json`.
4. **Verification:** Exact command to verify completion (e.g., `npx tsc --noEmit`, `npm run lint`, or `npm run build`).
