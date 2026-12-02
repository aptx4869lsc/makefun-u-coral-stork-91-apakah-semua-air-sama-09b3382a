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

interface Report {
  count: number;
  categories: Record<string, number>;
  samples: Array<{
    id: string;
    label: string;
    category: string;
    density_kg_m3: number;
  }>;
}

function readSamples(dir: string): Sample[] {
  const file = path.join(dir, 'samples.json');
  const raw = fs.readFileSync(file, 'utf8');
  const parsed: unknown = JSON.parse(raw);
  const list: unknown[] = Array.isArray(parsed) ? parsed : (parsed as { samples?: unknown[] }).samples ?? [];
  return list.map((item, index) => {
    const s = item as Record<string, unknown>;
    const num = (key: string, fallback: number): number => {
      const v = s[key];
      return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    };
    return {
      id: String(s.id ?? `sample-${index + 1}`),
      label: String(s.label ?? s.id ?? `sample-${index + 1}`),
      volume_ml: num('volume_ml', 0),
      temperature_c: num('temperature_c', 20),
      dissolved_solids_mg_l: num('dissolved_solids_mg_l', 0),
      ph: typeof s.ph === 'number' ? s.ph : undefined,
      source: typeof s.source === 'string' ? s.source : undefined,
    };
  });
}

function categoryOf(dissolved: number): string {
  if (dissolved < 50) return 'pure';
  if (dissolved < 300) return 'fresh';
  if (dissolved < 1000) return 'brackish';
  if (dissolved < 35000) return 'saline';
  return 'brine';
}

function densityOf(sample: Sample): number {
  const t = sample.temperature_c;
  const base = 999.842594 + 6.793952e-2 * t - 9.095290e-3 * t * t + 1.001685e-4 * Math.pow(t, 3) - 1.120083e-6 * Math.pow(t, 4) + 6.536332e-9 * Math.pow(t, 5);
  const salt = sample.dissolved_solids_mg_l / 1000;
  return Math.round((base + 0.8245 * salt) * 1000) / 1000;
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const categories: Record<string, number> = {};
  const rows = samples.map((s) => {
    const category = categoryOf(s.dissolved_solids_mg_l);
    categories[category] = (categories[category] ?? 0) + 1;
    return { id: s.id, label: s.label, category, density_kg_m3: densityOf(s) };
  });
  const report: Report = { count: samples.length, categories, samples: rows };
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
// revised in build pass 2: tightened output
