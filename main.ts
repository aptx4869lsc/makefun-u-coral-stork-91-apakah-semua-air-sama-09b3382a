import * as fs from 'node:fs';
import * as path from 'node:path';

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || '/input';
const OUTPUT_DIR = '/output';

interface Sample {
  id: string;
  label: string;
  volume_ml: number;
  temper_c: number;
  dissolved_solids_mg_l: number;
  ph?: number;
  source?: string;
}

function readSamples(dir: string): Sample[] {
  const primary = path.join(dir, 'samples.json');
  const fallback = path.join(dir, 'input', 'samples.json');
  const repoCopy = path.join(process.cwd(), 'input', 'samples.json');
  const candidates = [primary, fallback, repoCopy];
  for (const file of candidates) {
    if (fs.existsSync(file)) {
      const raw = fs.readFileSync(file, 'utf8');
      const parsed = JSON.parse(raw) as Sample[] | { samples: Sample[] };
      return Array.isArray(parsed) ? parsed : parsed.samples;
    }
  }
  throw new Error('no samples.json found in input dir');
}

function classify(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 60) return 'very soft';
  if (solids < 120) return 'soft';
  if (solids < 180) return 'moderately soft';
  if (solids < 300) return 'slightly hard';
  if (solids < 450) return 'hard';
  if (solids < 640) return 'very hard';
  return 'extremely hard';
}

function densityEstimate(sample: Sample): number {
  const base = 0.9982;
  const tempAdj = -(sample.temperature_c - 20) * 0.00025;
  const solidAdj = sample.dissolved_solids_mg_l / 1_000_000;
  return Math.round((base + tempAdj + solidAdj) * 10000) / 10000;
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
    mean_dissolved_solids_mg_l:
      Math.round(
        (rows.reduce((sum, row) => sum + row.dissolved_solids_mg_l, 0) /
          Math.max(rows.length, 1)) *
          100
      ) / 100,
    mean_temperature_c:
      Math.round(
        (rows.reduce((sum, row) => sum + row.temperature_c, 0) /
          Math.max(rows.length, 1)) *
          100
      ) / 100,
    mean_density_g_cm3:
      Math.round(
        (rows.reduce((sum, row) => sum + row.density_g_cm3, 0) /
          Math.max(rows.length, 1)) *
          10000
      ) / 10000,
  };
  return { generated_by: 'apakah-semua-air-sama', samples: rows, summary };
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
