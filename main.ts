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

function readSamples(dir: string): Sample[] {
  const file = path.join(dir, 'samples.json');
  if (!fs.existsSync(file)) {
    throw new Error(`no samples.json found in input dir: ${dir}`);
  }
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw) as Sample[] | { samples: Sample[] };
  const list = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('samples.json must contain a non-empty array of samples');
  }
  return list;
}

function classify(sample: Sample): string {
  const tds = sample.dissolved_solids_mg_l;
  if (tds < 150) return 'soft';
  if (tds < 500) return 'moderate';
  if (tds < 1000) return 'hard';
  return 'very-hard';
}

function densityEstimate(sample: Sample): number {
  const t = sample.temperature_c;
  const tds = sample.dissolved_solids_mg_l;
  const base = 1.0 + tds / 1_000_000;
  const tempAdj = -0.0002 * (t - 20);
  return Math.round((base + tempAdj) * 1e6) / 1e6;
}

function buildReport(samples: Sample[]) {
  const rows = samples.map((s) => ({
    id: s.id,
    label: s.label,
    classification: classify(s),
    density_estimate_g_per_ml: densityEstimate(s),
    dissolved_solids_mg_l: s.dissolved_solids_mg_l,
    temperature_c: s.temperature_c,
    ...(s.ph !== undefined ? { ph: s.ph } : {}),
    ...(s.source !== undefined ? { source: s.source } : {}),
  }));
  const summary = {
    count: rows.length,
    soft: rows.filter((r) => r.classification === 'soft').length,
    moderate: rows.filter((r) => r.classification === 'moderate').length,
    hard: rows.filter((r) => r.classification === 'hard').length,
    'very-hard': rows.filter((r) => r.classification === 'very-hard').length,
  };
  return { generated_by: 'apakah-semua-air-sama', samples: rows, summary };
}

function main() {
  const samples = readSamples(INPUT_DIR);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
