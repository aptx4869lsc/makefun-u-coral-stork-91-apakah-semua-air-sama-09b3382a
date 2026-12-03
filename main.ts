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

function classify(sample: Sample): string {
  const tds = sample.dissolved_solids_mg_l;
  if (tds < 50) return 'soft';
  if (tds < 300) return 'moderate';
  if (tds < 600) return 'hard';
  return 'very-hard';
}

function density(sample: Sample): number {
  const tds = sample.dissolved_solids_mg_l;
  const temp = sample.temperature_c;
  const base = 1.0 + tds / 1_000_000;
  const tempFactor = 1 - (temp - 4) * 0.0002;
  return Math.round((base * tempFactor) * 1e6) / 1e6;
}

function loadSamples(dir: string): Sample[] {
  const file = path.join(dir, 'samples.json');
  if (!fs.existsSync(file)) {
    throw new Error(`no samples.json found in input dir: ${dir}`);
  }
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Sample[] | { samples: Sample[] };
  const list = Array.isArray(raw) ? raw : raw.samples;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('samples.json must contain a non-empty array of samples');
  }
  return list;
}

function buildReport(samples: Sample[]): Record<string, unknown> {
  const rows = samples.map((s) => ({
    id: s.id,
    label: s.label,
    volume_ml: s.volume_ml,
    temperature_c: s.temperature_c,
    dissolved_solids_mg_l: s.dissolved_solids_mg_l,
    ph: s.ph ?? null,
    source: s.source ?? null,
    classification: classify(s),
    density_g_cm3: density(s),
  }));
  const byClass: Record<string, number> = {};
  for (const s of samples) {
    const c = classify(s);
    byClass[c] = (byClass[c] ?? 0) + 1;
  }
  return {
    sample_count: samples.length,
    classification_counts: byClass,
    samples: rows,
  };
}

function main(): void {
  const samples = loadSamples(INPUT_DIR);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
