# React Native Rules — Data Layer

Mandatory rules for how data flows through the app. Applies to every feature, chore, and bug fix.

## Stack

- **Storage:** `expo-sqlite` only. A local, on-device database is the single source of truth (offline-first, per `DESIGNS.md`).
- **Server state / caching:** `@tanstack/react-query` v5.
- **No auth.** No login, accounts, sessions, tokens, user IDs, or remote backend. Do not add auth libraries or `user_id` columns. All data belongs to the single device user.

## Layering (always this direction)

```
Screen / component  →  custom hook (src/hooks/queries)  →  service (src/services)  →  db (src/db)
```

| Layer | Location | May import | Must not |
|---|---|---|---|
| **DB** | `src/db/` | `expo-sqlite` | Know about React or TanStack Query |
| **Service** | `src/services/<domain>-service.ts` | `@/db`, `@/types` | Import React, hooks, or TanStack Query |
| **Hook** | `src/hooks/queries/use-<domain>.ts` | services, `query-keys`, TanStack Query | Contain SQL or call `getDb()` |
| **UI** | `src/app/`, `src/components/` | hooks | Import services, `@/db`, or `expo-sqlite`; call `useQuery`/`useMutation` directly |

### 1. DB (`src/db/`)

- `getDb()` in `src/db/client.ts` is the only way to get the database. It opens the DB once (singleton), enables `foreign_keys` and WAL, and runs migrations.
- Schema changes go in `src/db/migrations.ts` as a **new appended migration**. Never edit a migration that has already shipped. The version is tracked with `PRAGMA user_version`.
- Store weight in **kg** (`REAL`), timestamps as **epoch ms** (`INTEGER`), and booleans as `0/1`.
- Use **soft delete** (`deleted_at INTEGER NULL`) for user data. Every read filters `deleted_at IS NULL`.

### 2. Services (`src/services/`)

- One file per domain: `exercise-service.ts`, `workout-service.ts`, and so on. Export plain `async` functions (or one object of them).
- All SQL lives here. Always use **bound parameters** (`?` or `$name`). Never interpolate values into SQL strings.
- Map raw rows (snake_case, `0/1`) to typed models in `src/types/` (camelCase, booleans). Services return models, never raw rows.
- Wrap multi-statement writes in `db.withTransactionAsync`.
- Services must be unit-testable without React.

### 3. Custom hooks (`src/hooks/queries/`)

- **Every** query and mutation is wrapped in a custom hook: `useExercises()`, `useExercise(id)`, `useCreateExercise()`, and so on. Never call `useQuery`/`useMutation` inline in a screen.
- Query keys come only from the factory in `src/hooks/queries/query-keys.ts`. Never write ad-hoc key arrays.
- Mutations invalidate (or `setQueryData`) the affected keys in `onSuccess`. For latency-critical logging (completing a set), use optimistic updates.
- Hooks return the TanStack result object as-is, so screens can use `data`, `isPending`, `error`, and `mutate`.

### 4. QueryClient

- Created once in `src/lib/query-client.ts` and provided by `QueryProvider` in `src/app/_layout.tsx`.
- Local data has no network, so defaults are `networkMode: 'always'`, `retry: false`, and `staleTime: Infinity`. Freshness comes from **invalidation after mutations**, not from refetching.

## Adding a new domain (checklist)

1. Add a migration in `src/db/migrations.ts` if the schema changes.
2. Add model types in `src/types/`.
3. Add `src/services/<domain>-service.ts` with the SQL and row → model mapping.
4. Add keys to `query-keys.ts`.
5. Add `src/hooks/queries/use-<domain>.ts` with the query and mutation hooks.
6. Use only those hooks from the UI.

## Example

```ts
// src/services/exercise-service.ts
export async function listExercises(): Promise<Exercise[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ExerciseRow>(
    'SELECT * FROM exercises WHERE deleted_at IS NULL ORDER BY name'
  );
  return rows.map(toExercise);
}

// src/hooks/queries/use-exercises.ts
export function useExercises() {
  return useQuery({ queryKey: queryKeys.exercises.all, queryFn: listExercises });
}

// screen
const { data: exercises, isPending } = useExercises();
```

## Platform note

`expo-sqlite` on web needs extra setup (WASM and cross-origin isolation headers). The app targets iOS and Android. Don't spend effort on web support unless asked.
