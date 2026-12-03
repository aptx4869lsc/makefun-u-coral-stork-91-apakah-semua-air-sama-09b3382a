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

function loadSamples(): Sample[] {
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
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          return parsed as Sample[];
        }
      }
    } catch {
      // Try the next candidate.
    }
  }

  throw new Error('No samples.json found');
}

function classify(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 100) return 'very soft';
  if (solids < 300) return 'soft';
  if (solids < 600) return 'moderate';
  if (solids < 1200) return 'hard';
  return 'very hard';
}

function densityEstimate(sample: Sample): number {
  const base = 1.0 + sample.dissolved_solids_mg_l / 1000000;
  const tempAdjust = -(sample.temperature_c - 20) * 0.0002;
  return Math.round((base + tempAdjust) * 1000000) / 1000000;
}

function buildReport(samples: Sample[]): Record<string, unknown> {
  const rows = samples.map((sample) => ({
    id: sample.id,
    label: sample.label,
    classification: classify(sample),
    density_g_cm3: densityEstimate(sample),
    source: sample.source,
  }));

  const byClassification = rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.classification] = (acc[row.classification] || 0) + 1;
    return acc;
  }, {});

  return {
    generated_by: 'apakah-semua-air-sama',
    sample_count: rows.length,
    samples: rows,
    summary: byClassification,
  };
}

function main(): void {
  const samples = loadSamples();
  const report = buildReport(samples);

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const target = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(target, JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
