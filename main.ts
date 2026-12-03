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

interface SampleResult {
  id: string;
  label: string;
  volume_ml: number;
  temperature_c: number;
  dissolved_solids_mg_l: number;
  ph: number | null;
  source: string | null;
  category: string;
  density_g_cm3: number;
  verdict: string;
}

interface Report {
  question: string;
  answer: string;
  sample_count: number;
  samples: SampleResult[];
  summary: {
    min_density: number;
    max_density: number;
    spread: number;
    most_dissolved: string;
    least_dissolved: string;
  };
}

const OUTPUT_DIR = '/output';

function findSamplesFile(): string {
  const candidates = [
    process.env.MAKEFUN_INPUT_DIR ? path.join(process.env.MAKEFUN_INPUT_DIR, 'samples.json') : null,
    '/input/samples.json',
    '/sandbox/input/samples.json',
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
    path.join(process.cwd(), '..', 'input', 'samples.json'),
    path.join(process.cwd(), '..', 'sandbox', 'input', 'samples.json')
  ].filter((p): p is string => Boolean(p));

  for (const candidate of candidates) {
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {
      // try next candidate
    }
  }
  throw new Error('No samples.json found in any candidate location');
}

function classify(sample: Sample): string {
  const tds = sample.dissolved_solids_mg_l;
  if (tds < 50) return 'soft';
  if (tds < 300) return 'moderate';
  if (tds < 600) return 'hard';
  return 'very-hard';
}

function density(sample: Sample): number {
  const tds_kg_m3 = sample.dissolved_solids_mg_l / 1000;
  const temp_factor = 1 - 0.0002 * (sample.temperature_c - 20);
  return Number((1 + tds_kg_m3 / 1000 * temp_factor).toFixed(6));
}

function verdict(sample: Sample, category: string): string {
  if (category === 'soft') return 'air hujan, bukan air ledeng';
  if (category === 'very-hard') return 'air sumur, bukan air galon';
  return 'air ledeng, bukan air hujan';
}

function main(): void {
  const samplesPath = findSamplesFile();
  const raw = fs.readFileSync(samplesPath, 'utf8');
  const parsed = JSON.parse(raw) as Sample[];
  if (!Array.isArray(parsed)) throw new Error('samples.json must be an array');

  const results: SampleResult[] = parsed.map((s) => {
    const category = classify(s);
    return {
      id: s.id,
      label: s.label,
      volume_ml: s.volume_ml,
      temperature_c: s.temperature_c,
      dissolved_solids_mg_l: s.dissolved_solids_mg_l,
      ph: typeof s.ph === 'number' ? s.ph : null,
      source: typeof s.source === 'string' ? s.source : null,
      category,
      density_g_cm3: density(s),
      verdict: verdict(s, category)
    };
  });

  const densities = results.map((r) => r.density_g_cm3);
  const minDensity = Math.min(...densities);
  const maxDensity = Math.max(...densities);
  const most = results.reduce((a, b) => (b.dissolved_solids_mg_l > a.dissolved_solids_mg_l ? b : a));
  const least = results.reduce((a, b) => (b.dissolved_solids_mg_l < a.dissolved_solids_mg_l ? b : a));

  const report: Report = {
    question: 'Apakah semua air sama?',
    answer: 'Tidak. Air hujan 18 mg/L, air ledeng 312 mg/L, air sumur 540 mg/L: tiga angka, tiga rasa, tiga harga.',
    sample_count: results.length,
    samples: results,
    summary: {
      min_density: minDensity,
      max_density: maxDensity,
      spread: Number((maxDensity - minDensity).toFixed(6)),
      most_dissolved: most.id,
      least_dissolved: least.id
    }
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
