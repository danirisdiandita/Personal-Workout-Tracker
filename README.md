<div align="center">

<img src="docs/logo.svg" width="112" alt="Workoutz logo" />

# Workoutz

**A home strength program in your pocket.** Log a set with one tap and watch the dots fill in.

![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-0F1115?style=flat-square&logo=expo&logoColor=C6FF3D)
![React Native 0.88](https://img.shields.io/badge/React_Native-0.88-0F1115?style=flat-square&logo=react&logoColor=C6FF3D)
![Android](https://img.shields.io/badge/Android-ready-0F1115?style=flat-square&logo=android&logoColor=C6FF3D)
![Offline first](https://img.shields.io/badge/data-on_device-0F1115?style=flat-square&logo=sqlite&logoColor=C6FF3D)
![No account](https://img.shields.io/badge/account-not_needed-0F1115?style=flat-square)

<br />

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/today.png" width="200" alt="Today screen with the week's four sessions" /></td>
    <td align="center"><img src="docs/screenshots/session.png" width="200" alt="Session screen with logged sets and the rest timer" /></td>
    <td align="center"><img src="docs/screenshots/progress.png" width="200" alt="Progress screen with contribution dots and stats" /></td>
    <td align="center"><img src="docs/screenshots/plan.png" width="200" alt="Plan screen with the weekly schedule" /></td>
  </tr>
  <tr>
    <td align="center"><b>Today</b></td>
    <td align="center"><b>Session</b></td>
    <td align="center"><b>Progress</b></td>
    <td align="center"><b>Plan</b></td>
  </tr>
</table>

</div>

## Why Workoutz exists

Workoutz started as a spreadsheet: an 8-week, 4-day home program for dumbbells, a push-up board, and bodyweight. That is 192 rows of weight, reps, and effort, typed into cells between sets with sweaty thumbs.

The app keeps the same plan and the same data, and drops the typing. Each set comes pre-filled with what you did last time, so logging a set that matches the plan takes one tap. Everything stays on your phone. There is no account, no server, and no network needed.

## What you get

**Today.** The week at a glance. Four session cards show how many exercises you finished, and rest days tell you what comes next.

**Session logging.**
- Each set row is pre-filled from your last session. Tap ✓ to log it, or nudge the value with − and + first.
- Dumbbell exercises get a **kg per hand** stepper. Planks count seconds instead of reps.
- Log your effort as reps in reserve (RIR), and add a note if you want one.
- When every set hit the top of the rep range last time, a hint tells you to go heavier.
- An exercise marks itself done when all its sets are checked. You can also mark it done yourself, for the lighter first two weeks.
- Checking a set starts a rest timer with **−15**, **+15**, and **Skip**. The phone buzzes when rest is over.

**Progress dots.** A GitHub-style contribution graph of your training. Each column is a week and each row is a weekday. Rest days are dimmed, and today has an outline. Under the graph you see completed entries out of 192, sessions this week, your current streak, and total sets logged.

**Plan.** The full program as a reference: the weekly schedule, every exercise with its technique tip, and the how-to-use guide.

## The program

| Day | Weekday | Focus | Exercises |
| --- | --- | --- | --- |
| Day 1 | Monday | Upper A | Push-ups, one-arm row, floor press, shoulder press, biceps curl, forearm plank |
| Day 2 | Tuesday | Lower A | Goblet squat, Romanian deadlift, reverse lunge, glute bridge, calf raise, dead bug |
| Day 3 | Thursday | Upper B | Bent-over row, push-up variation, lateral raise, neutral-grip floor press, hammer curl, overhead triceps extension |
| Day 4 | Saturday | Lower B | Split squat, Romanian deadlift, sumo goblet squat, single-leg glute bridge, calf raise, side plank |

Wednesday, Friday, and Sunday are rest days. A session takes about 35 to 55 minutes. The plan runs for 8 weeks.

Week 1 is the calendar week of your first logged set. Romanian deadlift and calf raise appear on two days and share one history, so last time's numbers carry over between those days.

## How the dots light up

A dot's brightness shows the share of that day's planned exercises you finished.

| Level | Finished exercises |
| --- | --- |
| 0 | None |
| 1 | Fewer than a third |
| 2 | A third or more |
| 3 | Two thirds or more |
| 4 | All of them |

The streak counts planned training days in a row with at least one finished exercise. Rest days do not break it.

## Run it

You need Node 22. To build the Android app, you also need the Android SDK and JDK 17.

### Start the dev server

```bash
npm install
npx expo start
```

Open the app in Expo Go, or press `a` to open it on a connected Android device.

### Build and install the APK

1. Generate the native Android project. The `android/` folder is not committed.

	```bash
	npx expo prebuild --platform android
	```

2. Build a release APK. The flag limits the build to 64-bit ARM phones, which cuts the build time.

	```bash
	cd android
	./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
	```

3. Connect your phone with USB debugging turned on, then install the APK.

	```bash
	adb install -r app/build/outputs/apk/release/app-release.apk
	```

The release build is signed with the debug keystore, so it installs without signing setup. Set up a real keystore before you publish to a store.

### Change the plan

The plan comes from the original spreadsheet. `scripts/import-plan.py` reads it and writes `src/db/plan-seed.ts`.

```bash
python3 scripts/import-plan.py path/to/4_day_home_workout_plan.xlsm
```

The script needs `openpyxl`. It writes the same file every time for the same input, so a diff shows only real plan changes.

### Change the logo

The logo lives in `assets/brand/workoutz-mark.svg`. To regenerate every app icon, the Android adaptive icons, the splash image, and the favicon, run the script below. It needs `inkscape` and ImageMagick.

```bash
scripts/generate-icons.sh
```

## How it is built

Expo Router screens read data only through custom TanStack Query hooks. The hooks call plain service functions, and the services own all the SQL.

```mermaid
flowchart LR
	UI["Screens<br/>src/app"] --> Hooks["Query hooks<br/>src/hooks/queries"]
	Hooks --> Services["Services<br/>src/services"]
	Services --> DB[("SQLite<br/>workoutz.db")]
```

The database mirrors the spreadsheet. A logged exercise is one row per week, day, and exercise, and each set is a row under it. Every write is an upsert, so a double tap or a crash halfway through a save cannot create a duplicate set.

```text
src/
├── app/                  Screens (Expo Router)
│   ├── (tabs)/           Today, Progress, Plan
│   └── session/          Session logging, by week and day
├── components/           UI pieces: exercise card, stepper, rest timer, contribution graph
├── db/                   SQLite client, migrations, generated plan seed
├── hooks/queries/        TanStack Query hooks and query keys
├── lib/                  Pure logic: dates, contribution grid, streak
├── services/             All SQL: program, sessions, progress
└── types/                Domain models
scripts/
├── import-plan.py        Spreadsheet to plan seed
└── generate-icons.sh     Logo to every icon size
```

## Contributing

Read these before you change anything:

- [`AGENTS.md`](AGENTS.md) has the commands and the git workflow. Every change is made in its own git worktree and merged into `dev`.
- [`DESIGNS.md`](DESIGNS.md) has the product rules: logging a set takes at most two taps, the app works offline, and the data stays on the device.
- [`.agents/react-native-rules.md`](.agents/react-native-rules.md) has the data-layer rules.

Run these before you merge:

```bash
npx tsc --noEmit
npx expo lint
```
