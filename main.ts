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
    throw new Error('samples.json must hold a non-empty array of samples');
  }
  return list;
}

function classify(sample: Sample): string {
  const tds = sample.dissolved_solids_mg_l;
  if (tds < 50) return 'very low mineral';
  if (tds < 300) return 'low mineral';
  if (tds < 600) return 'moderate mineral';
  if (tds < 1000) return 'high mineral';
  return 'brackish or saline';
}

function densityEstimate(sample: Sample): number {
  const tds = sample.dissolved_solids_mg_l;
  const temp = sample.temperature_c;
  const base = 1 + tds / 1_000_000;
  const tempAdjust = 1 - 0.00025 * (temp - 20);
  return Math.round(base * tempAdjust * 1000) / 1000;
}

function buildReport(samples: Sample[]) {
  const rows = samples.map((sample) => ({
    id: sample.id,
    label: sample.label,
    volume_ml: sample.volume_ml,
    temperature_c: sample.temperature_c,
    dissolved_solids_mg_l: sample.dissolved_solids_mg_l,
    ph: sample.ph ?? null,
    source: sample.source ?? null,
    classification: classify(sample),
    density_estimate_g_cm3: densityEstimate(sample),
  }));
  const summary = {
    count: rows.length,
    min_tds: Math.min(...samples.map((s) => s.dissolved_solids_mg_l)),
    max_tds: Math.max(...samples.map((s) => s.dissolved_solids_mg_l)),
    mean_tds: Math.round(
      samples.reduce((acc, s) => acc + s.dissolved_solids_mg_l, 0) / samples.length,
    ),
  };
  return { generated_by: 'apakah-semua-air-sama', samples: rows, summary };
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

try {
  main();
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
}
