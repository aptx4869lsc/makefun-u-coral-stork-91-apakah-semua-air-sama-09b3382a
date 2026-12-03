import * as fs from 'node:fs';
import * as path from 'node:path';

interface Sample {
  id: string;
  label: string;
  volume_ml: number;
  temperature_c: number;
  dissolved_solids_mg_l: number;
  ph?: number;
  source?: string;
}

const OUTPUT_DIR = '/output';

function findSamplesFile(): string {
  const candidates = [
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
    '/input/samples.json',
    '/sandbox/input/samples.json',
    path.join(process.cwd(), 'samples.json'),
    '/samples.json'
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('No samples.json found in any candidate path');
}

function classify(sample: Sample): string {
  if (sample.dissolved_solids_mg_l < 50) return 'rain';
  if (sample.dissolved_solids_mg_l < 400) return 'tap';
  return 'sumur';
}

function densityEstimate(sample: Sample): number {
  const base = 1.0 + sample.dissolved_solids_mg_l / 1000000;
  const tempAdjust = (sample.temperature_c - 4) * 0.0002;
  return Math.round((base - tempAdjust) * 10000) / 10000;
}

function main(): void {
  const samplesPath = findSamplesFile();
  const raw = fs.readFileSync(samplesPath, 'utf-8');
  const samples: Sample[] = JSON.parse(raw);

  const report = {
    generated: 'apakah-semua-air-sama',
    sample_count: samples.length,
    samples: samples.map((s) => ({
      id: s.id,
      label: s.label,
      classification: classify(s),
      density_estimate_g_cm3: densityEstimate(s),
      dissolved_solids_mg_l: s.dissolved_solids_mg_l
    }))
  };

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
