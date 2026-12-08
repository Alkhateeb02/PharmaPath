import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();

const files = {
  "AGENTS.md": `# Project Agent Rules (Next.js + TypeScript)

## Stack & Conventions
- Framework: Next.js (App Router preferred; default to React Server Components)
- Language: TypeScript in strict mode (no \`any\`, no \`@ts-ignore\`, explicit return types on exported functions)
- Validation: Validate all external inputs and Server Action payloads with Zod

## Efficiency & Output Rules
- Read only targeted line ranges for files over 150 lines; use search before opening files.
- Keep responses concise: state modified files and verification commands without filler.
- Always run type-checking (\`npx tsc --noEmit\`) after TypeScript edits.
`,

  ".agents/skills/token-saver/SKILL.md": `---
name: token-saver
description: Minimizes input and output token consumption during coding, debugging, and refactoring tasks.
---
# Token Usage Rules

1. **Targeted Reads:** Never read entire files over 150 lines unless explicitly required. Search with grep/ripgrep first and inspect only relevant line ranges.
2. **Diff-Only Edits:** Apply minimal, surgical edits. Never print full unchanged files in chat explanations.
3. **Concise Output:** Skip conversational filler, recaps, and obvious summaries. Report only changed files, key decisions, and verification results.
4. **Context Hygiene:** Keep active skills lean and move large examples or schemas into a \`references/\` subfolder so they load only on demand.
`,

  ".agents/skills/prompt-optimizer/SKILL.md": `---
name: prompt-optimizer
description: Refines vague requests into structured, low-ambiguity specifications before writing code. Invoke with /prompt-optimizer.
---
# Prompt Optimization Workflow

When invoked via \`/prompt-optimizer\` or when a request is ambiguous, rewrite the task into these 4 blocks and confirm before modifying files:

1. **Goal:** One-sentence technical outcome.
2. **Target Scope:** Exact files/directories to create or modify, plus files explicitly out of scope.
3. **Stack & Constraints:** RSC vs. Client Component boundaries, TypeScript strictness, and existing dependencies from \`package.json\`.
4. **Verification:** Exact command to verify completion (e.g., \`npx tsc --noEmit\`, \`npm run lint\`, or \`npm run build\`).
`,

  ".agents/skills/nextjs-typescript-pro/SKILL.md": `---
name: nextjs-typescript-pro
description: Enforces production-grade Next.js App Router architecture and strict TypeScript patterns.
---
# Next.js & TypeScript Standards

## Next.js App Router
- **Server First:** Default to React Server Components (RSC). Add \`"use client"\` only at the lowest leaf component that requires browser APIs, state, or event handlers.
- **Data Fetching & Caching:** Fetch data directly in Server Components. Use explicit caching/revalidation strategies and avoid client-side \`useEffect\` data fetching when server fetching works.
- **Mutations:** Use Server Actions with typed result objects (\`{ ok: true; data: T } | { ok: false; error: string }\`) and validate inputs with Zod.
- **Bundle Discipline:** Avoid importing heavy server-only libraries into Client Components. Use \`next/dynamic\` for heavy client widgets.

## TypeScript Strictness
- **Zero \`any\`:** Use \`unknown\` with type guards or Zod schemas for untrusted data.
- **Type Utilities:** Prefer \`satisfies\`, discriminated unions, \`as const\`, and \`import type\` for type-only imports.
- **Error Handling:** Never swallow errors silently; narrow caught errors safely (\`error instanceof Error\`).
`,
};

for (const [relPath, content] of Object.entries(files)) {
  const fullPath = path.join(root, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, "utf8");
  console.log(`Created: ${relPath}`);
}

console.log("\nInstalling Vercel official Next.js/React agent skills...");
try {
  execSync("npx --yes skills add vercel-labs/agent-skills -a antigravity -y", {
    stdio: "inherit",
  });
} catch {
  console.log(
    "Skipped remote Vercel skill install (you can run `npx skills add vercel-labs/agent-skills -a antigravity` manually anytime)."
  );
}

console.log("\nSetup complete! Reload Antigravity IDE to activate your skills.");