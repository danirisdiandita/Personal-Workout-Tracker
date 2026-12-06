This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Product design

All product, UX, and data-model decisions follow `DESIGNS.md` (progressive overload, ≤2-tap set logging, offline-first). Read it before building any screen.

## Data layer

All data access follows `.agents/react-native-rules.md` — read it before touching data. In short: `expo-sqlite` local DB (no auth, no backend) → service files in `src/services/` (all SQL) → custom TanStack Query hooks in `src/hooks/queries/` → UI. Screens never call `useQuery`/`useMutation` or services directly.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Git workflow (ALWAYS follow)

Every task — feature, chore, or bug fix — is done in its own disposable git worktree, merged into `dev`, then thrown away. Never commit task work directly in the main checkout.

The **main checkout** is this directory (`gym-tracker/`). It stays on the `dev` branch and must always hold the latest `dev`.

### 1. Start: make a disposable worktree

```bash
# from the main checkout
git fetch origin 2>/dev/null || true

# create dev if it does not exist yet (from origin/dev if it exists, else from main)
git show-ref --verify --quiet refs/heads/dev || \
  git branch dev $(git show-ref --verify --quiet refs/remotes/origin/dev && echo origin/dev || echo main)

# keep the main checkout on an up-to-date dev
git switch dev
git show-ref --verify --quiet refs/remotes/origin/dev && git merge --ff-only origin/dev

# one branch + worktree per task, outside the repo so Metro/tsc never see it
git worktree add ../gym-tracker.worktrees/<type>-<short-name> -b <type>/<short-name> dev
cd ../gym-tracker.worktrees/<type>-<short-name>
npm install   # node_modules is not shared between worktrees
```

`<type>` is `feat`, `chore`, or `fix` (e.g. `feat/workout-log`, `fix/timer-reset`). Do all edits, commits, lint, and typecheck inside the worktree.

### 2. Finish: merge into `dev`, resolving conflicts

```bash
# inside the worktree, after committing and passing `npx expo lint` + `npx tsc --noEmit`
git merge dev          # bring in anything that landed on dev meanwhile
# on conflict: edit the conflicted files, keep both sides' intent, then
#   git add <files> && git commit
# re-run lint + typecheck after resolving

# back in the main checkout (which is on dev)
cd <main checkout>
git merge --no-ff <type>/<short-name>
```

If a conflict appears during the final merge, resolve it in the main checkout the same way (fix files → `git add` → `git commit`), then re-run lint and typecheck. Never leave `dev` with unresolved conflicts or failing checks, and never discard either side's changes just to get past a conflict.

### 3. Clean up and keep the main checkout current

```bash
git worktree remove ../gym-tracker.worktrees/<type>-<short-name>
git branch -d <type>/<short-name>
git switch dev   # main checkout must end on dev, at the latest commit
```

Because the merge happens in the main checkout, this directory always holds the latest `dev` once a task is done. Before starting any new task, update it again as in step 1 (fast-forward from `origin/dev` if it exists).

Do not push to `origin` or merge `dev` into `main` unless the user asks.
