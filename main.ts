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

function readSamples(dir: string): Sample[] {
  const file = path.join(dir, 'samples.json');
  if (!fs.existsSync(file)) {
    throw new Error(`samples.json not found in ${dir}`);
  }
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  const list: unknown = Array.isArray(parsed) ? parsed : (parsed as { samples?: unknown[] }).samples;
  if (!Array.isArray(list)) {
    throw new Error('samples.json must be an array or {samples:[...]}');
  }
  return list as Sample[];
}

function categoryOf(dissolved: number): string {
  if (dissolved < 300) return 'fresh';
  if (dissolved < 1000) return 'brackish';
  if (dissolved < 10000) return 'saline';
  return 'hypersaline';
}

function isPotable(s: Sample): boolean {
  if (s.ph !== undefined && (s.ph < 6.5 || s.ph > 8.5)) return false;
  return s.dissolved_solids_mg_l < 600;
}

function densityOf(s: Sample): number {
  const t = s.temperature_c;
  const base = 1000 - 0.0065 * t;
  const solids = 0.0007 * s.dissolved_solids_mg_l;
  return Math.round((base + solids) * 1000) / 1000;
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
    category: categoryOf(s.dissolved_solids_mg_l),
    density_kg_m3: densityOf(s),
    is_potable: isPotable(s),
  }));

  const counts: Record<string, number> = {};
  for (const r of results) {
    counts[r.category] = (counts[r.category] ?? 0) + 1;
  }

  const report = {
    generated_by: 'apakah-semua-air-sama',
    sample_count: results.length,
    categories: counts,
    samples: results,
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const out = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n', 'utf8');

  const potable = results.filter((r) => r.is_potable).length;
  process.stdout.write(
    `wrote ${out}: ${results.length} samples, ${potable} potable, categories ${JSON.stringify(counts)}\n`,
  );
}

main();
