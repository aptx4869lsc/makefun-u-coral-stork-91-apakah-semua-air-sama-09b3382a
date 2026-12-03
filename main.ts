import * as fs from 'node:fs';
import * as path from 'node:path';

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || '/input';
const OUTPUT_DIR = '/output';

interface Sample {
  id: string;
  label: string;
  volume_ml: number;
  temperation_c?: number;
  temperature_c: number;
  dissolved_solids_mg_l: number;
  ph: number;
  source: string;
}

function readSamples(): Sample[] {
  const candidates = [
    path.join(INPUT_DIR, 'samples.json'),
    '/input/samples.json',
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
    path.join(process.cwd(), 'samples.json'),
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf8');
        const parsed = JSON.parse(raw) as Sample[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // try the next candidate
    }
  }

  throw new Error('No samples.json found');
}

function classify(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 50) return 'rain';
  if (solids < 300) return 'soft';
  if (solids < 600) return 'moderate';
  return 'hard';
}

function density(sample: Sample): number {
  const base = 1000 + sample.dissolved_solids_mg_l / 1000;
  const temp = sample.temperature_c ?? 20;
  const adjusted = base - (temp - 4) * 0.2;
  return Math.round(adjusted * 100) / 100;
}

function buildReport(samples: Sample[]): object {
  const rows = samples.map((sample) => ({
    id: sample.id,
    label: sample.label,
    classification: classify(sample),
    density_kg_m3: density(sample),
    source: sample.source,
  }));

  const counts: Record<string, number> = {};
  for (const sample of samples) {
    const cls = classify(sample);
    counts[cls] = (counts[cls] || 0) + 1;
  }

  return {
    generated: 'apakah-semua-air-sama',
    sample_count: samples.length,
    classification_counts: counts,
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
}

main();
