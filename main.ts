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
  ph: number;
  source: string;
}

function readSamples(): Sample[] {
  const candidates = [
    path.join(INPUT_DIR, 'samples.json'),
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
    '/input/samples.json',
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf8');
        const parsed = JSON.parse(raw) as Sample[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // try next candidate
    }
  }

  throw new Error('No samples.json found');
}

function classify(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 50) return 'rain';
  if (solids < 300) return 'soft';
  if (solids < 600) return 'moderate';
  if (solids < 1200) return 'hard';
  return 'brackish';
}

function densityEstimate(sample: Sample): number {
  const solids = sample.dissolved_solids_mg_l;
  const temp = sample.temperature_c;
  const base = 1.0 + solids / 1_000_000;
  const tempAdjust = 1 - (temp - 4) * 0.0002;
  return Math.round((base * tempAdjust) * 1_000_000) / 1_000_000;
}

function buildReport(samples: Sample[]): object {
  const rows = samples.map((sample) => ({
    id: sample.id,
    label: sample.label,
    volume_ml: sample.volume_ml,
    temperature_c: sample.temperature_c,
    dissolved_solids_mg_l: sample.dissolved_solids_mg_l,
    ph: sample.ph,
    source: sample.source,
    classification: classify(sample),
    density_estimate: densityEstimate(sample),
  }));

  const byClass: Record<string, number> = {};
  for (const sample of samples) {
    const cls = classify(sample);
    byClass[cls] = (byClass[cls] || 0) + 1;
  }

  const totalVolume = samples.reduce((sum, s) => sum + s.volume_ml, 0);
  const avgSolids =
    samples.reduce((sum, s) => sum + s.dissolved_solids_mg_l, 0) / samples.length;

  return {
    generated_by: 'apakah-semua-air-sama',
    sample_count: samples.length,
    total_volume_ml: totalVolume,
    average_dissolved_solids_mg_l: Math.round(avgSolids * 100) / 100,
    classification_counts: byClass,
    samples: rows,
  };
}

function main(): void {
  const samples = readSamples();
  const report = buildReport(samples);

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const outPath = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  process.exit(0);
}

main();
