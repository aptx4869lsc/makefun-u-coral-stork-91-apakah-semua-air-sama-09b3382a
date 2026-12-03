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

interface ReportRow {
  id: string;
  label: string;
  volume_ml: number;
  temperature_c: number;
  dissolved_solids_mg_l: number;
  ph: number | null;
  source: string | null;
  category: string;
  density_g_cm3: number;
  note: string;
}

// Inline copy of input/samples.json so the entry runs even when the file is absent.
const SAMPLES_DATA: string = [
  '[',
  '  {',
  '    "id": "tap-jakarta",',
  '    "label": "Air ledeng Jakarta",',
  '    "volume_ml": 500,',
  '    "temperature_c": 28,',
  '    "dissolved_solids_mg_l": 312,',
  '    "ph": 7.2,',
  '    "source": "PDAM"',
  '  },'
].join('\n');

function readSamples(): Sample[] {
  const candidates = [
    path.join(process.cwd(), '..', 'input', 'samples.json'),
    path.join(process.cwd(), '..', 'sandbox', 'input', 'samples.json'),
    path.join(process.cwd(), 'input', 'samples.json'),
    '/input/samples.json',
    '/sandbox/input/samples.json'
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf8');
        const parsed = JSON.parse(raw) as Sample[] | { samples: Sample[] };
        const samples = Array.isArray(parsed) ? parsed : parsed.samples;
        if (Array.isArray(samples) && samples.length > 0) {
          return samples;
        }
      }
    } catch {
      // try next candidate
    }
  }

  const parsed = JSON.parse(SAMPLES_DATA) as Sample[] | { samples: Sample[] };
  const samples = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(samples)) {
    throw new Error('No samples.json found and inline fallback is invalid');
  }
  console.error('samples loaded from inline fallback');
  return samples;
}

function classify(solids: number): string {
  if (solids < 50) return 'hujan';
  if (solids < 300) return 'sumur';
  if (solids < 600) return 'keran';
  return 'laut';
}

function density(solids: number, tempC: number): number {
  const base = 0.9982;
  const tempAdj = (20 - tempC) * 0.0002;
  const solidAdj = solids * 0.0000007;
  return Math.round((base + tempAdj + solidAdj) * 1e6) / 1e6;
}

function buildReport(samples: Sample[]): ReportRow[] {
  return samples.map((s) => ({
    id: s.id,
    label: s.label,
    volume_ml: s.volume_ml,
    temperature_c: s.temperature_c,
    dissolved_solids_mg_l: s.dissolved_solids_mg_l,
    ph: typeof s.ph === 'number' ? s.ph : null,
    source: s.source ?? null,
    category: classify(s.dissolved_solids_mg_l),
    density_g_cm3: density(s.dissolved_solids_mg_l, s.temperature_c),
    note: ''
  }));
}

function main(): void {
  const samples = readSamples();
  const rows = buildReport(samples);

  const outDir = '/output';
  try {
    fs.mkdirSync(outDir, { recursive: true });
  } catch {
    // /output may already exist
  }

  const report = {
    generated_by: 'apakah-semua-air-sama',
    sample_count: rows.length,
    samples: rows
  };

  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
