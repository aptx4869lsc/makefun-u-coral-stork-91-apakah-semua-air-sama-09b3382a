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

interface Report {
  generated_from: string;
  sample_count: number;
  categories: Record<string, number>;
  samples: Array<{
    id: string;
    label: string;
    category: string;
    density_kg_m3: number;
  }>;
}

function readSamples(file: string): Sample[] {
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error('samples.json must contain a JSON array');
  }
  return parsed as Sample[];
}

function categoryFor(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 1000) return 'fresh';
  if (solids < 10000) return 'brackish';
  if (solids < 35000) return 'saline';
  return 'hypersaline';
}

function densityKgPerM3(sample: Sample): number {
  const t = sample.temperature_c;
  const solids = sample.dissolved_solids_mg_l;
  const base = 1000 - 0.0008 * (t - 4) * (t - 4) + solids / 1000;
  return Math.round(base * 1000) / 1000;
}

function buildReport(samples: Sample[]): Report {
  const categories: Record<string, number> = {};
  const rows = samples.map((sample) => {
    const category = categoryFor(sample);
    categories[category] = (categories[category] || 0) + 1;
    return {
      id: sample.id,
      label: sample.label,
      category,
      density_kg_m3: densityKgPerM3(sample),
    };
  });
  return {
    generated_from: path.join(INPUT_DIR, 'samples.json'),
    sample_count: samples.length,
    categories,
    samples: rows,
  };
}

function main(): void {
  const inputFile = path.join(INPUT_DIR, 'samples.json');
  const samples = readSamples(inputFile);
  const report = buildReport(samples);
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
