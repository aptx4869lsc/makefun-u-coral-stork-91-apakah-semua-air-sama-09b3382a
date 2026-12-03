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

function loadSamples(dir: string): Sample[] {
  const primary = path.join(dir, 'samples.json');
  const fallback = path.join(dir, '..', 'input', 'samples.json');
  const candidates = [primary, fallback];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const raw = fs.readFileSync(candidate, 'utf8');
      const parsed = JSON.parse(raw) as Sample[] | { samples: Sample[] };
      const samples = Array.isArray(parsed) ? parsed : parsed.samples;
      if (Array.isArray(samples) && samples.length > 0) {
        return samples;
      }
    }
  }
  throw new Error('no samples.json found in input dir');
}

function classify(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 100) return 'soft';
  if (solids < 400) return 'moderate';
  return 'hard';
}

function densityEstimate(sample: Sample): number {
  const base = 1.0;
  const solidsAdjust = sample.dissolved_solids_mg_l / 1_000_000;
  const tempAdjust = -(sample.temperature_c - 4) * 0.0002;
  return Math.round((base + solidsAdjust + tempAdjust) * 1_000_000) / 1_000_000;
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
    density_g_cm3: densityEstimate(sample),
  }));
  const summary = {
    count: rows.length,
    soft: rows.filter((r) => r.classification === 'soft').length,
    moderate: rows.filter((r) => r.classification === 'moderate').length,
    hard: rows.filter((r) => r.classification === 'hard').length,
    mean_dissolved_solids_mg_l:
      Math.round(
        (rows.reduce((acc, r) => acc + r.dissolved_solids_mg_l, 0) /
          (rows.length || 1)) *
          100,
      ) / 100,
  };
  return { generated_by: 'apakah-semua-air-sama', samples: rows, summary };
}

function main(): void {
  const samples = loadSamples(INPUT_DIR);
  const report = buildReport(samples);
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  const outPath = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(`wrote ${outPath} with ${report.samples.length} samples`);
}

main();
