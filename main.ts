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

function readSamples(inputDir: string): Sample[] {
  const candidates = [
    path.join(inputDir, 'samples.json'),
    path.join(inputDir, 'input', 'samples.json'),
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) {
      const raw = fs.readFileSync(file, 'utf8');
      const parsed = JSON.parse(raw) as Sample[] | { samples: Sample[] };
      if (Array.isArray(parsed)) return parsed;
      if (parsed && Array.isArray(parsed.samples)) return parsed.samples;
      throw new Error('samples.json must be an array or {samples:[...]}');
    }
  }
  throw new Error(`samples.json not found in ${inputDir}`);
}

function classify(sample: Sample): string {
  const tds = sample.dissolved_solids_mg_l;
  if (tds < 100) return 'soft';
  if (tds < 400) return 'moderate';
  if (tds < 600) return 'hard';
  return 'very-hard';
}

function densityEstimate(sample: Sample): number {
  const tds = sample.dissolved_solids_mg_l;
  const temp = sample.temperature_c;
  const base = 1000 + tds * 0.7;
  const tempAdjust = (temp - 20) * 0.2;
  return Math.round((base - tempAdjust) * 1000) / 1000;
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
    density_g_cm3: densityEstimate(s),
  }));
  const totalVolume = samples.reduce((sum, s) => sum + s.volume_ml, 0);
  const avgTds = samples.length
    ? Math.round((samples.reduce((sum, s) => sum + s.dissolved_solids_mg_l, 0) / samples.length) * 100) / 100
    : 0;
  return {
    question: 'Apakah semua air sama?',
    sample_count: samples.length,
    total_volume_ml: totalVolume,
    average_dissolved_solids_mg_l: avgTds,
    samples: rows,
  };
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
