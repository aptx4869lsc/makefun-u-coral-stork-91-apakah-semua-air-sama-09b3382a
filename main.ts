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
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Sample[] | { samples: Sample[] };
  const list = Array.isArray(raw) ? raw : raw.samples;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('samples.json must hold a non-empty array of samples');
  }
  return list;
}

function classify(sample: Sample): string {
  const tds = sample.dissolved_solids_mg_l;
  if (tds < 50) return 'rain';
  if (tds < 300) return 'soft';
  if (tds < 600) return 'moderate';
  return 'hard';
}

function densityEstimate(sample: Sample): number {
  const base = 1.0 + sample.dissolved_solids_mg_l / 1_000_000;
  const tempAdj = -(sample.temperature_c - 4) * 0.0002;
  return Number((base + tempAdj).toFixed(6));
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
    class: classify(s),
    density_g_per_ml: densityEstimate(s),
  }));
  const byClass: Record<string, number> = {};
  for (const s of samples) {
    const c = classify(s);
    byClass[c] = (byClass[c] ?? 0) + 1;
  }
  return {
    generated_by: 'apakah-semua-air-sama',
    sample_count: samples.length,
    class_counts: byClass,
    samples: rows,
    punchline: 'Air ledeng, air hujan, air galon: sama-sama air, beda nasib.',
  };
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
