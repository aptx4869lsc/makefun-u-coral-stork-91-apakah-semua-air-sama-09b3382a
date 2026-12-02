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

function loadSamples(inputDir: string): Sample[] {
  const primary = path.join(inputDir, 'samples.json');
  const fallback = path.join(inputDir, '..', 'input', 'samples.json');
  const file = fs.existsSync(primary) ? primary : fallback;
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw) as Sample[] | { samples: Sample[] };
  const samples = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(samples)) {
    throw new Error('samples.json must be an array or {samples:[...]}');
  }
  return samples;
}

function classify(sample: Sample): string {
  const ds = sample.dissolved_solids_mg_l;
  if (ds < 300) return 'fresh';
  if (ds < 1000) return 'brackish';
  return 'saline';
}

function densityEstimate(sample: Sample): number {
  const base = 1000 - 0.3 * sample.dissolved_solids_mg_l;
  const tempAdj = -0.2 * (sample.temperature_c - 20);
  return Math.round((base + tempAdj) * 1000) / 1000;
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
    classification: classify(s),
    density_kg_m3: densityEstimate(s),
  }));
  const counts: Record<string, number> = {};
  for (const s of samples) {
    const c = classify(s);
    counts[c] = (counts[c] ?? 0) + 1;
  }
  return {
    question: 'Apakah semua air sama?',
    answer: 'Tidak. Setiap sampel berbeda berdasarkan padatan terlarut, suhu, dan sumbernya.',
    sample_count: samples.length,
    classification_counts: counts,
    samples: rows,
  };
}

function main(): void {
  const samples = loadSamples(INPUT_DIR);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
