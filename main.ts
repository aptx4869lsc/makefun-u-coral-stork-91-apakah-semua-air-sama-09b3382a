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

interface SampleFile {
  samples?: Sample[];
}

interface Result {
  id: string;
  label: string;
  volume_ml: number;
  temperature_c: number;
  dissolved_solids_mg_l: number;
  ph: number | null;
  source: string | null;
  category: string;
  density_kg_m3: number;
  is_potable: boolean;
}

function readSamples(inputDir: string): Sample[] {
  const candidates = [
    path.join(inputDir, 'samples.json'),
    path.join(inputDir, 'input', 'samples.json'),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const raw = fs.readFileSync(candidate, 'utf8');
      const parsed = JSON.parse(raw) as Sample[] | SampleFile;
      const samples = Array.isArray(parsed) ? parsed : parsed.samples ?? [];
      if (samples.length === 0) {
        throw new Error(`no samples found in ${candidate}`);
      }
      return samples;
    }
  }

  throw new Error(`samples.json not found in ${inputDir}`);
}

function classify(solids: number): string {
  if (solids < 300) return 'fresh';
  if (solids < 1000) return 'brackish';
  if (solids < 5000) return 'saline';
  return 'hypersaline';
}

function isPotable(sample: Sample): boolean {
  if (sample.dissolved_solids_mg_l > 600) return false;
  if (sample.ph !== undefined && (sample.ph < 6.5 || sample.ph > 8.5)) return false;
  return true;
}

function density(sample: Sample): number {
  const t = sample.temperature_c;
  const solids = sample.dissolved_solids_mg_l;
  const base = 1000 - 0.0065 * (t - 4);
  const added = solids / 1000;
  return Math.round((base + added) * 1000) / 1000;
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const results: Result[] = samples.map((s) => ({
    id: s.id,
    label: s.label,
    volume_ml: s.volume_ml,
    temperature_c: s.temperature_c,
    dissolved_solids_mg_l: s.dissolved_solids_mg_l,
    ph: s.ph ?? null,
    source: s.source ?? null,
    category: classify(s.dissolved_solids_mg_l),
    density_kg_m3: density(s),
    is_potable: isPotable(s),
  }));

  const summary = {
    count: results.length,
    potable: results.filter((r) => r.is_potable).length,
    categories: results.reduce<Record<string, number>>((acc, r) => {
      acc[r.category] = (acc[r.category] ?? 0) + 1;
      return acc;
    }, {}),
  };

  const report = { samples: results, summary };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
