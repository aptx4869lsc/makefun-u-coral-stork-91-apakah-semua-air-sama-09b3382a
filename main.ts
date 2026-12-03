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
  if (tds < 50) return 'ultra-pure';
  if (tds < 300) return 'soft';
  if (tds < 600) return 'moderate';
  if (tds < 1000) return 'hard';
  return 'brackish';
}

function densityEstimate(sample: Sample): number {
  const tds = sample.dissolved_solids_mg_l;
  const tempC = sample.temperature_c;
  const base = 1.0 + tds / 1_000_000;
  const tempAdjust = 1 - (tempC - 4) * 0.0002;
  return Math.round((base * tempAdjust) * 1_000_000) / 1_000_000;
}

function readSamples(inputDir: string): Sample[] {
  const candidates = [
    path.join(inputDir, 'samples.json'),
    path.join(inputDir, 'input', 'samples.json'),
    path.join(inputDir, 'sandbox', 'input', 'samples.json'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return JSON.parse(fs.readFileSync(candidate, 'utf8')) as Sample[];
    }
  }
  throw new Error('samples.json not found in input directories');
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report = {
    generated_by: 'apakah-semua-air-sama',
    sample_count: samples.length,
    samples: samples.map((s) => ({
      id: s.id,
      label: s.label,
      volume_ml: s.volume_ml,
      temperature_c: s.temperature_c,
      dissolved_solids_mg_l: s.dissolved_solids_mg_l,
      classification: classify(s),
      density_estimate: densityEstimate(s),
    })),
  };
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
