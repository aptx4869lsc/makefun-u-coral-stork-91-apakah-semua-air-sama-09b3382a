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

function readSamples(file: string): Sample[] {
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { samples?: unknown[] }).samples)
      ? (parsed as { samples: unknown[] }).samples
      : [];
  return list.map((item, index) => {
    const record = item as Record<string, unknown>;
    const num = (key: string): number => {
      const value = Number(record[key]);
      return Number.isFinite(value) ? value : 0;
    };
    return {
      id: String(record.id ?? `sample-${index + 1}`),
      label: String(record.label ?? ''),
      volume_ml: num('volume_ml'),
      temperature_c: num('temperature_c'),
      dissolved_solids_mg_l: num('dissolved_solids_mg_l'),
      ...(record.ph !== undefined ? { ph: num('ph') } : {}),
      ...(record.source !== undefined ? { source: String(record.source) } : {}),
    };
  });
}

function classify(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 50) return 'pure';
  if (solids < 500) return 'low-mineral';
  if (solids < 1500) return 'moderate-mineral';
  return 'high-mineral';
}

function densityEstimate(sample: Sample): number {
  const base = 1 + (sample.dissolved_solids_mg_l / 1_000_000) * 0.7;
  const temperatureAdjustment = -(sample.temperature_c - 4) * 0.0002;
  return Number((base + temperatureAdjustment).toFixed(6));
}

function main(): void {
  const inputFile = path.join(INPUT_DIR, 'samples.json');
  const samples = readSamples(inputFile);
  const report = {
    question: 'Apakah semua air sama?',
    answer: 'Tidak. Air berbeda berdasarkan padatan terlarut, suhu, pH, dan sumbernya.',
    sample_count: samples.length,
    samples: samples.map((sample) => ({
      id: sample.id,
      label: sample.label,
      classification: classify(sample),
      density_estimate_kg_per_m3: densityEstimate(sample),
      ...(sample.ph !== undefined ? { ph: sample.ph } : {}),
      ...(sample.source !== undefined ? { source: sample.source } : {}),
    })),
  };
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
