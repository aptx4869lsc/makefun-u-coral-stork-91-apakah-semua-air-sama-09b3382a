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
  const file = path.join(dir, 'samples.json');
  if (!fs.existsSync(file)) {
    throw new Error(`samples.json not found in ${dir}`);
  }
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw) as Sample[] | { samples: Sample[] };
  const list = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(list)) {
    throw new Error('samples.json must be an array or {samples:[...]}');
  }
  return list;
}

function classify(s: Sample): string {
  if (s.dissolved_solids_mg_l < 150) return 'fresh';
  if (s.dissolved_solids_mg_l < 1000) return 'brackish';
  return 'saline';
}

function density(s: Sample): number {
  const tempK = s.temperature_c + 273.15;
  const tempFactor = 1 - 0.00028 * (s.temperature_c - 4);
  const saltFactor = 0.0007 * (s.dissolved_solids_mg_l / 1000);
  return (1000 + s.dissolved_solids_mg_l / 1000 * 0.7) * tempFactor + saltFactor;
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report = {
    count: samples.length,
    samples: samples.map((s) => ({
      id: s.id,
      label: s.label,
      classification: classify(s),
      density_kg_m3: Number(density(s).toFixed(6)),
      volume_ml: s.volume_ml,
      temperature_c: s.temperature_c,
      dissolved_solids_mg_l: s.dissolved_solids_mg_l,
      ph: s.ph ?? null,
      source: s.source ?? null,
    })),
  };
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
