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
    '/input/samples.json',
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
    'input/samples.json',
    'sandbox/input/samples.json',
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
      // try next candidate
    }
  }

  throw new Error('No samples.json found');
}

function classify(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 50) return 'very soft';
  if (solids < 150) return 'soft';
  if (solids < 300) return 'moderately hard';
  if (solids < 600) return 'hard';
  return 'very hard';
}

function densityEstimate(sample: Sample): number {
  const base = 1000 + sample.dissolved_solids_mg_l / 1000;
  const tempAdjust = (sample.temperature_c - 20) * 0.0002;
  return Math.round((base - base * tempAdjust) * 1000) / 1000;
}

function buildReport(samples: Sample[]): object {
  const rows = samples.map((sample) => ({
    id: sample.id,
    label: sample.label,
    source: sample.source,
    classification: classify(sample),
    density_kg_per_m3: densityEstimate(sample),
    volume_ml: sample.volume_ml,
    temperature_c: sample.temperature_c,
    dissolved_solids_mg_l: sample.dissolved_solids_mg_l,
    ph: sample.ph,
  }));

  const totalVolume = samples.reduce((sum, s) => sum + s.volume_ml, 0);
  const avgSolids =
    samples.reduce((sum, s) => sum + s.dissolved_solids_mg_l, 0) / samples.length;

  return {
    generated_from: 'apakah-semua-air-sama',
    sample_count: samples.length,
    total_volume_ml: totalVolume,
    average_dissolved_solids_mg_l: Math.round(avgSolids * 100) / 100,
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

  console.log("You say all water is the same because you never had to carry it from a well, boil it over a fire, or watch your grandmother make it taste like a feast.");
}

main();
// revised in build pass 2: tightened output
