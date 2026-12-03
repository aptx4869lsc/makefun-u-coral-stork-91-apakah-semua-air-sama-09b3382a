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

// Inline fallback so the entry runs even when /input/samples.json is absent.
const SAMPLES_DATA: string = JSON.stringify([
  {
    id: 'tap-jakarta',
    label: 'Air ledeng Jakarta',
    volume_ml: 500,
    temperature_c: 28,
    dissolved_solids_mg_l: 312,
    ph: 7.2,
    source: 'PDAM',
  },
  {
    id: 'rain-bandung',
    label: 'Hujan Bandung',
    volume_ml: 500,
    temperature_c: 22,
    dissolved_solids_mg_l: 18,
    ph: 6.1,
    source: 'hujan',
  },
  {
    id: 'well-bogor',
    label: 'Sumur Bogor',
    volume_ml: 500,
    temperature_c: 26,
    dissolved_solids_mg_l: 540,
    ph: 7.8,
    source: 'sumur',
  },
  {
    id: 'tap-surabaya',
    label: 'Air ledeng Surabaya',
    volume_ml: 500,
    temperature_c: 30,
    dissolved_solids_mg_l: 388,
    ph: 7.4,
    source: 'PDAM',
  },
  {
    id: 'rain-yogyakarta',
    label: 'Hujan Yogyakarta',
    volume_ml: 500,
    temperature_c: 24,
    dissolved_solids_mg_l: 24,
    ph: 6.4,
    source: 'hujan',
  },
  {
    id: 'well-semarang',
    label: 'Sumur Semarang',
    volume_ml: 500,
    temperature_c: 27,
    dissolved_solids_mg_l: 610,
    ph: 7.6,
    source: 'sumur',
  },
  {
    id: 'tap-solo',
    label: 'Air ledeng Solo',
    volume_ml: 500,
    temperature_c: 29,
    dissolved_solids_mg_l: 356,
    ph: 7.3,
    source: 'PDAM',
  },
  {
    id: 'rain-malang',
    label: 'Hujan Malang',
    volume_ml: 500,
    temperature_c: 21,
    dissolved_solids_mg_l: 15,
    ph: 5.9,
    source: 'hujan',
  },
]);

function readSamples(): Sample[] {
  const candidates = [
    path.join(process.cwd(), '..', 'input', 'samples.json'),
    path.join(process.cwd(), '..', 'sandbox', 'input', 'samples.json'),
    path.join(process.cwd(), 'input', 'samples.json'),
    '/input/samples.json',
    '/sandbox/input/samples.json',
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8'));
        const samples = Array.isArray(parsed) ? parsed : parsed.samples;
        if (Array.isArray(samples)) {
          return samples as Sample[];
        }
      }
    } catch {
      // ignore and try the next candidate
    }
  }

  const parsed = JSON.parse(SAMPLES_DATA);
  const samples = Array.isArray(parsed) ? parsed : parsed.samples;
  if (Array.isArray(samples)) {
    console.error('samples loaded from inline fallback');
    return samples as Sample[];
  }
  throw new Error('No samples.json found');
}

function classify(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 50) return 'fresh';
  if (solids < 1000) return 'brackish';
  return 'salty';
}

function densityEstimate(sample: Sample): number {
  const solids = sample.dissolved_solids_mg_l;
  const temp = sample.temperature_c;
  // crude deterministic estimate: fresh water ~1.000 g/ml, solids add mass
  const base = 1 + solids / 1_000_000;
  const tempAdjust = (20 - temp) * 0.0002;
  return Math.round((base + tempAdjust) * 1_000_000) / 1_000_000;
}

function main(): void {
  const samples = readSamples();

  const report = {
    generated_by: 'apakah-semua-air-sama',
    sample_count: samples.length,
    samples: samples.map((s) => ({
      id: s.id,
      label: s.label,
      classification: classify(s),
      density_g_ml: densityEstimate(s),
      dissolved_solids_mg_l: s.dissolved_solids_mg_l,
      temperature_c: s.temperature_c,
      ph: s.ph ?? null,
      source: s.source ?? null,
    })),
    summary: {
      fresh: samples.filter((s) => classify(s) === 'fresh').length,
      brackish: samples.filter((s) => classify(s) === 'brackish').length,
      salty: samples.filter((s) => classify(s) === 'salty').length,
    },
  };

  const outDir = '/output';
  try {
    fs.mkdirSync(outDir, { recursive: true });
  } catch {
    // /output may already exist
  }

  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.error('report written to /output/report.json');
}

main();
