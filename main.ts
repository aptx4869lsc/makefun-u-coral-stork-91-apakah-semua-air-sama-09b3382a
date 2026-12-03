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
  const fallback = path.join(dir, 'input', 'samples.json');
  const target = fs.existsSync(primary) ? primary : fallback;
  if (!fs.existsSync(target)) {
    throw new Error('no samples.json found in input dir');
  }
  const raw = fs.readFileSync(target, 'utf8');
  const parsed = JSON.parse(raw) as unknown;
  const list = Array.isArray(parsed) ? parsed : (parsed as { samples?: Sample[] }).samples;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('samples.json must contain a non-empty array');
  }
  return list;
}

function classify(s: Sample): string {
  const tds = s.dissolved_solids_mg_l;
  if (tds < 50) return 'rain';
  if (tds < 300) return 'soft';
  if (tds < 600) return 'moderate';
  if (tds < 1200) return 'hard';
  return 'brackish';
}

function density(s: Sample): number {
  const t = s.temperature_c;
  const tds = s.dissolved_solids_mg_l;
  const base = 999.842594 + 6.793952e-2 * t - 9.095290e-3 * t * t
    + 1.001685e-4 * t * t * t - 1.120083e-6 * t * t * t * t
    + 6.536332e-9 * t * t * t * t * t;
  const salt = 0.7 * tds / 1000;
  return Math.round((base + salt) * 1000) / 1000;
}

function buildReport(samples: Sample[]) {
  const rows = samples.map((s) => ({
    id: s.id,
    label: s.label,
    volume_ml: s.volume_ml,
    temperature_c: s.temperature_c,
    dissolved_solids_mg_l: s.dissolved_solids_mg_l,
    ph: s.ph ?? null,
    source: s.source ?? null,
    class: classify(s),
    density_kg_m3: density(s),
  }));
  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.class] = (counts[r.class] || 0) + 1;
  const totalTds = rows.reduce((a, r) => a + r.dissolved_solids_mg_l, 0);
  return {
    generated_by: 'apakah-semua-air-sama',
    sample_count: rows.length,
    class_counts: counts,
    mean_dissolved_solids_mg_l: Math.round((totalTds / rows.length) * 100) / 100,
    samples: rows,
  };
}

function main() {
  const samples = readSamples(INPUT_DIR);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const out = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n', 'utf8');
  process.stdout.write(`wrote ${out} (${report.sample_count} samples)\n`);
}

main();
