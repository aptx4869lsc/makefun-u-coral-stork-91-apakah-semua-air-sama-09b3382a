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
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  const list = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(list)) {
    throw new Error('samples.json must be an array or {samples:[...]}');
  }
  return list as Sample[];
}

function classify(sample: Sample): string {
  const tds = sample.dissolved_solids_mg_l;
  if (tds < 300) return 'fresh';
  if (tds < 1000) return 'brackish';
  return 'saline';
}

function densityKgPerMl(sample: Sample): number {
  const tds = sample.dissolved_solids_mg_l;
  const temp = sample.temperature_c;
  const base = 1.0 - 0.0002 * (tds / 1000);
  const tempAdj = 0.00021 * (temp - 4);
  return base - tempAdj;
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
    density_kg_per_ml: Number(densityKgPerMl(s).toFixed(6)),
  }));
  const counts: Record<string, number> = {};
  for (const s of samples) {
    const c = classify(s);
    counts[c] = (counts[c] ?? 0) + 1;
  }
  return {
    sample_count: samples.length,
    classification_counts: counts,
    samples: rows,
  };
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const outFile = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
