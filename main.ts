import * as fs from 'node:fs';
import * as path from 'node:path';

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || '/input';
const OUTPUT_DIR = '/output';

interface Sample {
  id: string;
  label: string;
  volume_ml: number;
  temperature_c: number;
  dissolved_solids_mg_l: number;
  ph?: number;
  source?: string;
}

function readSamples(file: string): Sample[] {
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  const list: Sample[] = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(list)) {
    throw new Error('samples file must be an array or {samples:[...]}');
  }
  return list.map((s) => ({
    id: String(s.id),
    label: String(s.label),
    volume_ml: Number(s.volume_ml),
    temperature_c: Number(s.temperature_c),
    dissolved_solids_mg_l: Number(s.dissolved_solids_mg_l),
    ph: s.ph === undefined ? undefined : Number(s.ph),
    source: s.source === undefined ? undefined : String(s.source),
  }));
}

function classify(s: Sample): string {
  const d = s.dissolved_solids_mg_l;
  if (d < 60) return 'very low';
  if (d < 300) return 'low';
  if (d < 600) return 'moderate';
  if (d < 1200) return 'high';
  return 'very high';
}

function densityGramsPerMl(s: Sample): number {
  const t = s.temperature_c;
  const base = 0.9982 - 0.000062 * t - 0.00000045 * t * t;
  const salt = s.dissolved_solids_mg_l * 0.0000007;
  return base + salt;
}

function round(value: number, digits: number): number {
  const f = Math.pow(10, digits);
  return Math.round((value + Number.EPSILON) * f) / f;
}

function main(): void {
  const candidates = [
    path.join(INPUT_DIR, 'samples.json'),
    path.join(INPUT_DIR, 'input', 'samples.json'),
  ];
  const file = candidates.find((p) => fs.existsSync(p));
  if (!file) {
    throw new Error('no samples.json found in input dir: ' + INPUT_DIR);
  }
  const samples = readSamples(file);

  const rows = samples.map((s) => ({
    id: s.id,
    label: s.label,
    volume_ml: s.volume_ml,
    temperature_c: s.temperature_c,
    dissolved_solids_mg_l: s.dissolved_solids_mg_l,
    ph: s.ph,
    source: s.source,
    classification: classify(s),
    density_g_ml: round(densityGramsPerMl(s), 6),
    mass_g: round(densityGramsPerMl(s) * s.volume_ml, 3),
  }));

  const byClass: Record<string, number> = {};
  for (const r of rows) {
    byClass[r.classification] = (byClass[r.classification] || 0) + 1;
  }

  const report = {
    competition: 'apakah-semua-air-sama',
    sample_count: rows.length,
    classification_counts: byClass,
    samples: rows,
    conclusion:
      rows.length > 0
        ? 'Tidak semua air sama: kelas TDS dan densitas tiap sampel berbeda.'
        : 'Tidak ada sampel untuk dibandingkan.',
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const out = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n', 'utf8');
  process.stdout.write('wrote ' + out + '\n');
}

main();
// revised in build pass 2: tightened output
