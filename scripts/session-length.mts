// Estimates minutes per program day from the seed data: warm-up, main, and main + extras.
// Run: node scripts/session-length.mts
const { PLAN_EXERCISES, PROGRAM_DAYS } = await import('../src/db/plan-seed.ts');
const { WARMUP_EXERCISES } = await import('../src/db/warmups.ts');
const { EXTRA_EXERCISES } = await import('../src/db/extras.ts');

type Item = (typeof WARMUP_EXERCISES)[number];

const SECONDS_PER_REP = 3;
const SETUP_SECONDS = 30;

function seconds(e: Item): number {
  const target = (e.repMin + e.repMax) / 2;
  const work = (e.repUnit === 'seconds' ? target : target * SECONDS_PER_REP) * (e.perSide ? 2 : 1);
  return SETUP_SECONDS + e.targetSets * (work + e.restSeconds);
}

const minutes = (items: Item[]) => items.reduce((sum, e) => sum + seconds(e), 0) / 60;

const warmup = minutes(WARMUP_EXERCISES);
const rows = PROGRAM_DAYS.map((day) => {
  const main = PLAN_EXERCISES.filter((e) => e.dayPosition === day.position);
  const extras = EXTRA_EXERCISES.filter((e) => e.dayPosition === day.position);
  const mainMin = warmup + minutes(main);
  return {
    day: day.focus,
    main: main.length,
    extras: extras.length,
    'warm-up + main (min)': Math.round(mainMin),
    'with extras (min)': Math.round(mainMin + minutes(extras)),
  };
});
console.table(rows);
