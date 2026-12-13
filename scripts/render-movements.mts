import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { register } from 'node:module';
import path from 'node:path';

// The app imports extensionless paths (Metro and tsc resolve them); Node's strip-types loader needs `.ts`.
register(
  'data:text/javascript,' +
    encodeURIComponent(`
      export async function resolve(specifier, context, next) {
        try { return await next(specifier, context); }
        catch (error) {
          if (specifier.startsWith('.') && !specifier.endsWith('.ts')) return next(specifier + '.ts', context);
          throw error;
        }
      }`)
);

const { MOVEMENTS } = await import('../src/lib/movement/movements.ts');
const { frameMovement, samplePose, solvePose } = await import('../src/lib/movement/solve.ts');
const { FLOOR_Y } = await import('../src/lib/movement/skeleton.ts');
const { PLAN_EXERCISES } = await import('../src/db/plan-seed.ts');
const { WARMUP_EXERCISES } = await import('../src/db/warmups.ts');
const { EXTRA_EXERCISES } = await import('../src/db/extras.ts');
type Movement = import('../src/lib/movement/types.ts').Movement;

const outDir = process.argv[2] ?? '/tmp/claude-1000/s/677051223172/scratchpad/movements';
const PHASES = Number(process.env.PHASES ?? 6);
const CELL = 140;
const LABEL_W = 230;
const COLORS = { near: '#1E2227', body: '#1E2227', far: '#9AA0A8', prop: '#33711A', ground: '#C9C3B4' };

const problems: string[] = [];
const names = [...new Set([...WARMUP_EXERCISES, ...PLAN_EXERCISES, ...EXTRA_EXERCISES].map((e) => e.name))];
for (const name of names) if (!MOVEMENTS[name]) problems.push(`missing movement: ${name}`);
for (const name of Object.keys(MOVEMENTS)) if (!names.includes(name)) problems.push(`movement not in plan: ${name}`);

function limbKinds(movement: Movement) {
  return movement.keyframes.map((k) =>
    [k.arms.near, k.arms.far, k.legs.near, k.legs.far].map((l) => ('reach' in l ? 'r' : 'a')).join('')
  );
}

function cell(movement: Movement, phase: number, x0: number, y0: number) {
  const f = frameMovement(movement);
  const k = CELL / 100;
  const shapes = solvePose(samplePose(movement, phase), movement.view, movement.props);
  const body = shapes
    .map((s) => {
      const x1 = x0 + (s.from.x * f.scale + f.dx) * k;
      const y1 = y0 + (s.from.y * f.scale + f.dy) * k;
      const x2 = x0 + (s.to.x * f.scale + f.dx) * k;
      const y2 = y0 + (s.to.y * f.scale + f.dy) * k;
      const w = s.thickness * f.scale * k;
      return `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="${COLORS[s.layer]}" stroke-width="${w.toFixed(2)}" stroke-linecap="round"/>`;
    })
    .join('');
  return `<g><clipPath id="c${x0}-${y0}"><rect x="${x0}" y="${y0}" width="${CELL}" height="${CELL}"/></clipPath><rect x="${x0}" y="${y0}" width="${CELL}" height="${CELL}" fill="#F6F3EC" stroke="#DDD"/><g clip-path="url(#c${x0}-${y0})">${body}</g></g>`;
}

const ROWS_PER_SHEET = 6;
const report: string[] = [];
const rows: string[] = [];
const only = process.env.ONLY?.split('|');
const entries = Object.entries(MOVEMENTS).filter(([name]) => !only || only.includes(name));
entries.forEach(([name, movement], row) => {
  const kinds = new Set(limbKinds(movement));
  if (kinds.size > 1) problems.push(`${name}: keyframes mix reach and angle limbs`);
  let sink = 0;
  for (let i = 0; i < 96; i++) {
    for (const s of solvePose(samplePose(movement, i / 96), movement.view, movement.props)) {
      if (s.layer === 'ground' || s.kind === 'prop') continue;
      sink = Math.max(sink, Math.max(s.from.y, s.to.y) + s.thickness / 2 - FLOOR_Y);
    }
  }
  if (sink > 0.8) problems.push(`${name}: sinks ${sink.toFixed(1)} units into the floor`);
  report.push(`${name.padEnd(38)} view=${movement.view.padEnd(5)} keyframes=${movement.keyframes.length} lowest-edge=${sink >= 0 ? '+' : ''}${sink.toFixed(2)}`);
  const y0 = 10 + (row % ROWS_PER_SHEET) * (CELL + 10);
  const cells = Array.from({ length: PHASES }, (_, i) => cell(movement, i / PHASES, LABEL_W + i * (CELL + 8), y0)).join('');
  rows.push(`<text x="10" y="${y0 + CELL / 2}" font-family="sans-serif" font-size="15">${name}</text>${cells}`);
});

const width = LABEL_W + PHASES * (CELL + 8) + 10;
mkdirSync(outDir, { recursive: true });
const written: string[] = [];
for (let sheet = 0; sheet * ROWS_PER_SHEET < rows.length; sheet++) {
  const chunk = rows.slice(sheet * ROWS_PER_SHEET, (sheet + 1) * ROWS_PER_SHEET);
  const height = 10 + chunk.length * (CELL + 10);
  const svg = path.join(outDir, `movements-${sheet + 1}.svg`);
  const png = path.join(outDir, `movements-${sheet + 1}.png`);
  writeFileSync(svg, `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="white"/>${chunk.join('')}</svg>`);
  execFileSync('inkscape', [svg, '--export-type=png', `--export-filename=${png}`], { stdio: 'ignore' });
  written.push(png);
}

console.log(report.join('\n'));
console.log(`\n${entries.length} movements, ${names.length} plan exercises\n${written.join('\n')}`);
if (problems.length) {
  console.error(`\n${problems.join('\n')}`);
  process.exit(1);
}
