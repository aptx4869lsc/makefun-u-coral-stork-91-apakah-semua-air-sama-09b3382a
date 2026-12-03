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
  const primary = path.join(dir, 'samples.json');
  const fallback = path.join(dir, '..', 'input', 'samples.json');
  const target = fs.existsSync(primary) ? primary : fallback;
  if (!fs.existsSync(target)) {
    throw new Error('no samples.json found in input dir');
  }
  const raw = fs.readFileSync(target, 'utf8');
  const parsed = JSON.parse(raw) as Sample[] | { samples: Sample[] };
  const list = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('samples.json must be a non-empty array');
  }
  return list;
}

function classify(s: Sample): string {
  const tds = s.dissolved_solids_mg_l;
  if (tds < 100) return 'soft';
  if (tds < 500) return 'moderate';
  if (tds < 1000) return 'hard';
  return 'very-hard';
}

function density(s: Sample): number {
  const base = 1.0 + s.dissolved_solids_mg_l / 1_000_000;
  const tempAdj = -(s.temperature_c - 20) * 0.0002;
  return Math.round((base + tempAdj) * 1e6) / 1e6;
}

function buildReport(samples: Sample[]): object {
  const rows = samples.map((s) => ({
    id: s.id,
    label: s.label,
    volume_ml: s.volume_ml,
    temperature_c: s.temperature_c,
    dissolved_solids_mg_l: s.dissolved_solids_mg_l,
    ph: s.ph ?? null,
    source: s.source ?? null,
    classification: classify(s),
    density_g_per_ml: density(s),
  }));
  const byClass: Record<string, number> = {};
  for (const s of samples) {
    const c = classify(s);
    byClass[c] = (byClass[c] ?? 0) + 1;
  }
  const totalTds = samples.reduce((a, s) => a + s.dissolved_solids_mg_l, 0);
  return {
    generated_by: 'apakah-semua-air-sama',
    sample_count: samples.length,
    class_counts: byClass,
    average_dissolved_solids_mg_l: Math.round((totalTds / samples.length) * 10) / 10,
    samples: rows,
  };
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report = buildReport(samples);
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  const outPath = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  process.stdout.write(`wrote ${outPath} (${samples.length} samples)\n`);
}

main();
