# DESIGNS.md — Gym Tracker Design Principles

The product and UX philosophy for this app. Read it before designing any screen or data model. When a feature idea conflicts with these principles, the principles win unless the user decides otherwise.

## Core philosophy

1. **Progressive overload is the product.** The app exists to help the lifter do a little more than last time: more weight, more reps, or more sets. Every screen should make "what did I do last time, and what should I beat today" obvious.
2. **Logging must be faster than a notebook.** A set should be loggable in one tap when it matches the plan, and in two or three when it doesn't. If logging is slow, people stop logging.
3. **The gym is a hostile environment.** Sweaty hands, gloves, bad signal, phone on a bench, between heavy sets. Design for one-handed use, big tap targets, glanceable numbers, and no network dependency.
4. **Consistency beats intensity.** Reward showing up (streaks, weekly sessions, total volume) as much as PRs.
5. **The data belongs to the user.** Store it locally first, never lose a set, and make export easy.

## Training concepts the app must model

| Concept | Meaning | How the app uses it |
|---|---|---|
| **Exercise** | A movement (e.g. Barbell Back Squat) with equipment type and primary/secondary muscles | Library with search and custom exercises |
| **Set** | weight × reps, plus optional RPE/RIR, set type, notes | The atomic unit of logging |
| **Set type** | warm-up, working, drop set, failure | Warm-ups are excluded from volume and PRs |
| **Workout / session** | An ordered list of exercises and sets done on one date | What the user logs live |
| **Routine / template** | A reusable plan (e.g. "Push A") with target sets × reps | Starts a session prefilled |
| **Program** | Routines arranged in a weekly split (PPL, Upper/Lower, Full Body, 5/3/1-style) | Later phase; optional |
| **Superset / circuit** | Exercises grouped and alternated | Grouped visually; rest timer runs after the group |
| **RPE / RIR** | Effort rating (RPE 1–10, or reps in reserve) | Optional per set, hidden by default |
| **Volume** | sets × reps × weight, plus *hard sets per muscle per week* | Progress and balance views |
| **Estimated 1RM** | Epley: `weight × (1 + reps / 30)` for reps ≤ 12 | PR tracking and strength trend charts |
| **PR** | Best weight, best reps at a given weight, best e1RM, best session volume | Celebrated as soon as a set is logged |

Common evidence-based guidance to show (never enforce): roughly **10–20 hard sets per muscle group per week** for hypertrophy, most working sets **0–3 reps from failure**, and **double progression** (hit the top of the rep range on every set, then add weight).

## Logging UX rules

- **Prefill from history.** Each new set shows the previous session's weight × reps for that exercise and set number as placeholder values. Tapping ✓ accepts them.
- **One-tap complete.** Checking a set marks it done and **auto-starts the rest timer**: per-exercise default, roughly 90s for accessories and 2–3 min for compounds, adjustable with ±15s.
- **Rest timer is always visible** during a session (sticky bar), keeps running in the background, and sends a notification or haptic when rest ends.
- **Steppers over keyboards.** Weight changes by the smallest plate increment (2.5 kg / 5 lb), reps by 1. A numeric keypad is available on tap but never required.
- **Inline progression hint.** If every set last time hit the top of the rep range, suggest the next weight ("+2.5 kg?").
- **Never lose a session.** Persist after every set. An in-progress workout survives app kills and restarts.
- **Edit freely.** Reorder, add, skip, or swap exercises mid-session without leaving the screen.
- **Finish summary.** Show duration, total volume, sets, PRs hit, and comparison to the last time this routine was done.
- **Plate calculator** for barbell lifts: given a target weight and bar weight, show plates per side.

## Screens (MVP)

1. **Today / Start**: start an empty workout, start from a routine, or resume the active one. Shows this week's sessions at a glance.
2. **Active workout**: the logging screen described above. This is the most important screen, so optimize it first.
3. **Routines**: create and edit templates (exercises, target sets × reps, rest).
4. **Exercise library**: search, filter by muscle or equipment, add custom exercises. The exercise detail page shows history, PRs, and an e1RM chart.
5. **History**: calendar or list of past sessions. Sessions can be opened and edited.
6. **Progress**: weekly volume per muscle group, sessions per week, bodyweight (optional), and strength trends.
7. **Settings**: units (kg/lb), plate increments, default rest times, RPE on/off, theme, export/import (CSV/JSON).

## Visual design

- **Dark mode first** (gyms are dim, and it saves battery), with full light mode support.
- **Numbers are the hero.** Weight and reps use large, tabular (monospaced) figures. Labels are secondary.
- **Minimum 48pt tap targets**, and larger for the set ✓ and steppers. Keep primary actions in the bottom half of the screen.
- **Color has meaning, used sparingly:** one accent for primary actions and completed sets, gold for PRs, and muted styling for warm-up sets. Never rely on color alone.
- **Haptics** on set complete, PR, and rest end.
- **No clutter during a session.** No ads, no social prompts, no modal interruptions.

## Data & architecture principles

- **Offline-first, local storage as the source of truth** (e.g. SQLite via `expo-sqlite`). Any sync or backup is added later and is optional.
- **Store raw facts, derive everything else.** Persist sets (exercise, weight, unit, reps, RPE, type, timestamps). Compute volume, e1RM, and PRs from them, and cache only for performance.
- **Store weight in one canonical unit** (kg) and convert for display, so switching units never corrupts history.
- **Exercises have stable IDs**, so renaming an exercise keeps its history.
- **Soft-delete** sessions and sets, so an accidental delete can be undone.

## Non-goals (for now)

- Social feeds, followers, likes
- AI coaching or auto-generated programs
- Cardio/GPS tracking and wearable integrations
- Nutrition or calorie tracking
- Accounts or login required to use the app

## Decision checklist for any new feature

1. Does it help the user progressively overload or train consistently?
2. Does it keep logging a set at ≤ 2 taps?
3. Does it work offline, one-handed, mid-set?
4. Does it keep the user's data safe and exportable?

If any answer is "no", rethink the feature or defer it.
