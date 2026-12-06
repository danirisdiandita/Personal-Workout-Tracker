# CLAUDE.md

Read and follow @AGENTS.md — it is the single source of project instructions (Expo conventions, commands, and the mandatory git worktree → `dev` workflow).

Key rule, repeated for emphasis: every feature, chore, or bug fix gets its own disposable git worktree, is merged into `dev` (create `dev` if missing, resolve any conflicts), and the main checkout always ends on the latest `dev`.

For product/UX decisions (screens, logging flow, data model), follow @DESIGNS.md.
