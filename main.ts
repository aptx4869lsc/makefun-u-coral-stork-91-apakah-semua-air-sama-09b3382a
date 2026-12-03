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
  const sandbox = path.join(dir, 'sandbox', 'input', 'samples.json');
  const candidates = [primary, fallback, sandbox];
  for (const file of candidates) {
    if (fs.existsSync(file)) {
      const raw = fs.readFileSync(file, 'utf8');
      const parsed = JSON.parse(raw) as Sample[] | { samples: Sample[] };
      return Array.isArray(parsed) ? parsed : parsed.samples;
    }
  }
  throw new Error('samples.json not found in ' + dir);
}

function classify(sample: Sample): string {
  const tds = sample.dissolved_solids_mg_l;
  if (tds < 50) return 'very low';
  if (tds < 300) return 'low';
  if (tds < 600) return 'moderate';
  if (tds < 1000) return 'high';
  return 'very high';
}

function densityEstimate(sample: Sample): number {
  const tds = sample.dissolved_solids_mg_l;
  const temp = sample.temperature_c;
  const base = 1.0 + tds / 1_000_000;
  const tempFactor = 1 - (temp - 4) * 0.0002;
  return Math.round((base * tempFactor) * 1e6) / 1e6;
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
    density_estimate: densityEstimate(s),
  }));
  const byClass: Record<string, number> = {};
  for (const s of samples) {
    const c = classify(s);
    byClass[c] = (byClass[c] ?? 0) + 1;
  }
  const totalTds = samples.reduce((acc, s) => acc + s.dissolved_solids_mg_l, 0);
  return {
    generated_by: 'apakah-semua-air-sama',
    sample_count: samples.length,
    classification_counts: byClass,
    average_dissolved_solids_mg_l: Math.round((totalTds / samples.length) * 10) / 10,
    samples: rows,
  };
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const outFile = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log('wrote ' + outFile + ' with ' + samples.length + ' samples');
}

main();
