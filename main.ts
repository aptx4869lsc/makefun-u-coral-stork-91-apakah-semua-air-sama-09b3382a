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

function readSamples(): Sample[] {
  const file = path.join(INPUT_DIR, 'samples.json');
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) return parsed as Sample[];
  if (parsed && Array.isArray(parsed.samples)) return parsed.samples as Sample[];
  throw new Error('samples.json must be an array or {samples:[...]}');
}

function classify(ds: number): string {
  if (ds < 1000) return 'fresh';
  if (ds <= 2000) return 'brackish';
  if (ds <= 5000) return 'saline';
  return 'brine';
}

function density(ds: number, tempC: number): number {
  const base = 999.842594 + 6.793952e-2 * tempC - 9.095290e-3 * tempC * tempC
    + 1.001685e-4 * tempC * tempC * tempC - 1.120083e-6 * tempC * tempC * tempC * tempC
    + 6.536332e-9 * tempC * tempC * tempC * tempC * tempC;
  const salt = ds / 1e6;
  return base + 0.824493 * salt * 1000;
}

function round(value: number, digits: number): number {
  const f = Math.pow(10, digits);
  return Math.round((value + Number.EPSILON) * f) / f;
}

function main(): void {
  const samples = readSamples();
  const records = samples.map((s) => {
    const cat = classify(s.dissolved_solids_mg_l);
    const rho = density(s.dissolved_solids_mg_l, s.temperature_c);
    const massG = rho * s.volume_ml;
    return {
      id: s.id,
      label: s.label,
      category: cat,
      density_kg_m3: round(rho / 1000, 6),
      mass_g: round(massG, 4),
      verdict: cat === 'fresh' ? 'similar' : 'different',
    };
  });
  const report = {
    generated: ' Apakah Semua Air Sama? deterministic report',
    count: records.length,
    fresh: records.filter((r) => r.category === 'fresh').length,
    non_fresh: records.filter((r) => r.category !== 'fresh').length,
    all_same: records.every((r) => r.category === 'fresh'),
    samples: records,
  };
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
// revised in build pass 2: tightened output
