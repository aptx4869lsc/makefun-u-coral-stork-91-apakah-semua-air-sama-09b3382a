import * as fs from 'node:fs';
import * as path from 'node:path';

interface Sample {
  id: string;
  label: string;
  volume_ml: number;
  temperature_c: number;
  dissolved_solids_mg_l: number;
  ph?: number;
  source?: string;
}

function readJson(file: string): unknown {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
}

function isSample(value: unknown): value is Sample {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.id === 'string'
    && typeof record.label === 'string'
    && typeof record.volume_ml === 'number'
    && typeof record.temperature_c === 'number'
    && typeof record.dissolved_solids_mg_l === 'number';
}

function loadSamples(raw: unknown): Sample[] {
  const list = Array.isArray(raw) ? raw : (raw as { samples?: unknown })?.samples;
  if (!Array.isArray(list)) {
    throw new Error('samples.json must be an array or {samples:[...]}');
  }
  return list.filter(isSample);
}

function classify(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 50) return 'rain';
  if (solids < 600) return 'tap';
  return 'well';
}

function densityEstimate(sample: Sample): number {
  const base = 1.0 + sample.dissolved_solids_mg_l / 1_000_000;
  const tempAdjust = (20 - sample.temperature_c) * 0.0002;
  return Math.round((base + tempAdjust) * 1e6) / 1e6;
}

function buildReport(samples: Sample[]): Record<string, unknown> {
  const rows = samples.map((sample) => ({
    id: sample.id,
    label: sample.label,
    volume_ml: sample.volume_ml,
    temperature_c: sample.temperature_c,
    dissolved_solids_mg_l: sample.dissolved_solids_mg_l,
    ph: sample.ph ?? null,
    source: sample.source ?? null,
    class: classify(sample),
    density_estimate_g_cm3: densityEstimate(sample),
  }));
  const counts: Record<string, number> = {};
  for (const sample of samples) {
    const classification = classify(sample);
    counts[classification] = (counts[classification] ?? 0) + 1;
  }
  return {
    generated_by: 'apakah-semua-air-sama',
    sample_count: samples.length,
    class_counts: counts,
    samples: rows,
  };
}

function findSamplesFile(): string {
  const candidates = [
    process.env.MAKEFUN_INPUT_DIR ? path.join(process.env.MAKEFUN_INPUT_DIR, 'samples.json') : '',
    '/input/samples.json',
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'samples.json'),
    '/sandbox/input/samples.json',
    path.join(__dirname, 'input', 'samples.json'),
    path.join(__dirname, 'sandbox', 'input', 'samples.json'),
  ].filter(Boolean) as string[];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  throw new Error('No samples.json found');
}

function main(): void {
  const samplesFile = findSamplesFile();
  const samples = loadSamples(readJson(samplesFile));
  const report = buildReport(samples);
  const outDir = '/output';
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
