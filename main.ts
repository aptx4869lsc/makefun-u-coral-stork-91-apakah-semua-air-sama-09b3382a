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

function readSamples(dir: string): Sample[] {
  const file = path.join(dir, 'samples.json');
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  const list: Sample[] = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(list)) {
    throw new Error('samples.json must be an array or {samples:[...]}');
  }
  return list.map((s) => ({
    id: String(s.id),
    label: String(s.label),
    volume_ml: Number(s.volume_ml),
    temperature_c: Number(s.temperature_c),
    dissolved_solids_mg_l: Number(s.dissolved_solids_mg_l),
    ...(s.ph !== undefined ? { ph: Number(s.ph) } : {}),
    ...(s.source !== undefined ? { source: String(s.source) } : {}),
  }));
}

function classify(s: Sample): string {
  const tds = s.dissolved_solids_mg_l;
  if (tds < 50) return 'very low';
  if (tds < 300) return 'low';
  if (tds < 600) return 'moderate';
  if (tds < 1200) return 'high';
  return 'very high';
}

function density(s: Sample): number {
  const t = s.temperature_c;
  const tds = s.dissolved_solids_mg_l;
  const base = 1000 * (1 - Math.max(0, t - 4) * 0.0002);
  const salt = tds * 0.0007;
  return Math.round((base + salt) * 1000) / 1000;
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report = {
    generated_by: 'apakah-semua-air-sama',
    sample_count: samples.length,
    samples: samples.map((s) => ({
      id: s.id,
      label: s.label,
      volume_ml: s.volume_ml,
      temperature_c: s.temperature_c,
      dissolved_solids_mg_l: s.dissolved_solids_mg_l,
      ph: s.ph ?? null,
      source: s.source ?? null,
      classification: classify(s),
      estimated_density_g_per_ml: density(s),
    })),
    summary: {
      distinct_classes: [...new Set(samples.map(classify))].sort(),
      mean_tds: Math.round(
        (samples.reduce((a, s) => a + s.dissolved_solids_mg_l, 0) /
          Math.max(1, samples.length)) *
          100) /
          100,
      ),
    },
  };
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
