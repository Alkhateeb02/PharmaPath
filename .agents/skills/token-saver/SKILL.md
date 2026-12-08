---
name: token-saver
description: Minimizes input and output token consumption during coding, debugging, and refactoring tasks.
---
# Token Usage Rules

1. **Targeted Reads:** Never read entire files over 150 lines unless explicitly required. Search with grep/ripgrep first and inspect only relevant line ranges.
2. **Diff-Only Edits:** Apply minimal, surgical edits. Never print full unchanged files in chat explanations.
3. **Concise Output:** Skip conversational filler, recaps, and obvious summaries. Report only changed files, key decisions, and verification results.
4. **Context Hygiene:** Keep active skills lean and move large examples or schemas into a `references/` subfolder so they load only on demand.
