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
    throw new Error('no samples.json found in input dir: ' + file);
  }
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw) as unknown;
  const list = Array.isArray(parsed) ? parsed : (parsed as { samples?: Sample[] }).samples;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('samples.json must be a non-empty array');
  }
  return list;
}

function classify(sample: Sample): string {
  const tds = sample.dissolved_solids_mg_l;
  if (tds < 50) return 'soft';
  if (tds < 600) return 'moderate';
  if (tds < 1200) return 'hard';
  return 'very-hard';
}

function density(sample: Sample): number {
  const tds = sample.dissolved_solids_mg_l;
  const temp = sample.temperature_c;
  const base = 999.842594 + 6.793952e-2 * temp - 9.095290e-3 * temp * temp
    + 1.001685e-4 * temp * temp * temp - 1.120083e-6 * temp * temp * temp * temp
    + 6.536332e-9 * temp * temp * temp * temp * temp;
  const salt = tds / 1000;
  return Math.round((base + salt * 0.7) * 1000) / 1000;
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const rows = samples.map((s) => ({
    id: s.id,
    label: s.label,
    volume_ml: s.volume_ml,
    temperature_c: s.temperature_c,
    dissolved_solids_mg_l: s.dissolved_solids_mg_l,
    ph: s.ph ?? null,
    source: s.source ?? null,
    class: classify(s),
    density_g_cm3: density(s)
  }));
  rows.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const report = {
    question: 'Apakah semua air sama?',
    answer: "Air keran yang kau bilang 'berbau' itu sebenarnya air yang lebih jujur daripada air botolan yang kau beli dengan harga apartemen.",
    sample_count: rows.length,
    samples: rows
  };
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
// revised in build pass 2: tightened output
