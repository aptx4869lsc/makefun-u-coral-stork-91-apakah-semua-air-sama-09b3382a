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
  generated_by: string;
  sample_count: number;
  samples: Array<{
    id: string;
    label: string;
    classification: string;
    density_kg_m3: number;
    volume_ml: number;
    temperature_c: number;
    dissolved_solids_mg_l: number;
    ph: number | null;
    source: string | null;
  }>;
  summary: {
    fresh: number;
    brackish: number;
    saline: number;
    average_density_kg_m3: number;
  };
}

function readSamples(file: string): Sample[] {
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  const list = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(list)) {
    throw new Error('samples file must be an array or {samples:[...]}');
  }
  return list.map((item: Sample) => {
    const sample: Sample = {
      id: String(item.id),
      label: String(item.label),
      volume_ml: Number(item.volume_ml),
      temperature_c: Number(item.temperature_c),
      dissolved_solids_mg_l: Number(item.dissolved_solids_mg_l),
    };
    if (item.ph !== undefined && item.ph !== null) {
      sample.ph = Number(item.ph);
    }
    if (item.source !== undefined && item.source !== null) {
      sample.source = String(item.source);
    }
    return sample;
  });
}

function classify(sample: Sample): string {
  const ds = sample.dissolved_solids_mg_l;
  if (ds < 1000) return 'fresh';
  if (ds < 35000) return 'brackish';
  return 'saline';
}

function density(sample: Sample): number {
  const t = sample.temperature_c;
  const base = 1000 - 0.0065 * (t - 4);
  const ds = sample.dissolved_solids_mg_l;
  const salt = ds * 0.0007;
  return Math.round((base + salt) * 1000) / 1000;
}

function main(): void {
  const file = path.join(INPUT_DIR, 'samples.json');
  const samples = readSamples(file);

  const rows = samples.map((sample) => {
    return {
      id: sample.id,
      label: sample.label,
      classification: classify(sample),
      density_kg_m3: density(sample),
      volume_ml: sample.volume_ml,
      temperature_c: sample.temperature_c,
      dissolved_solids_mg_l: sample.dissolved_solids_mg_l,
      ph: sample.ph === undefined ? null : sample.ph,
      source: sample.source === undefined ? null : sample.source,
    };
  });

  const counts = { fresh: 0, brackish: 0, saline: 0 };
  for (const row of rows) {
    counts[row.classification] += 1;
  }

  const average =
    rows.length === 0
      ? 0
      : Math.round(
          (rows.reduce((sum, row) => sum + row.density_kg_m3, 0) / rows.length) *
            1000,
        ) / 1000;

  const report: Report = {
    generated_by: 'apakah-semua-air-sama',
    sample_count: rows.length,
    samples: rows,
    summary: {
      fresh: counts.fresh,
      brackish: counts.brackish,
      saline: counts.saline,
      average_density_kg_m3: average,
    },
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
