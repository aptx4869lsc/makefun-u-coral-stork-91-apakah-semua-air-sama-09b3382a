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

const SAMPLES_DATA = [
  { id: 'tap-jakarta', label: 'Air ledeng Jakarta', volume_ml: 500, temperature_c: 28, dissolved_solids_mg_l: 312, ph: 7.2, source: 'PDAM' },
  { id: 'rain-bandung', label: 'Hujan Bandung', volume_ml: 500, temperature_c: 24, dissolved_solids_mg_l: 18, ph: 5.6, source: 'gentong' },
  { id: 'tap-surabaya', label: 'Air ledeng Surabaya', volume_ml: 500, temperature_c: 30, dissolved_solids_mg_l: 428, ph: 7.8, source: 'PDAM' },
  { id: 'sumur-semarang', label: 'Air sumur Semarang', volume_ml: 500, temperature_c: 26, dissolved_solids_mg_l: 610, ph: 7.1, source: 'sumur' },
  { id: 'galon-jakarta', label: 'Air galon Jakarta', volume_ml: 500, temperature_c: 22, dissolved_solids_mg_l: 96, ph: 6.9, source: 'galon' },
  { id: 'botol-bali', label: 'Air botol Bali', volume_ml: 500, temperature_c: 27, dissolved_solids_mg_l: 142, ph: 7.0, source: 'botol' },
  { id: 'tap-medan', label: 'Air ledeng Medan', volume_ml: 500, temperature_c: 29, dissolved_solids_mg_l: 355, ph: 7.4, source: 'PDAM' },
  { id: 'hujan-surabaya', label: 'Hujan Surabaya', volume_ml: 500, temperature_c: 25, dissolved_solids_mg_l: 22, ph: 5.9, source: 'gentong' },
  { id: 'sumur-jakarta', label: 'Air sumur Jakarta', volume_ml: 500, temperature_c: 28, dissolved_solids_mg_l: 720, ph: 6.8, source: 'sumur' },
  { id: 'galon-bandung', label: 'Air galon Bandung', volume_ml: 500, temperature_c: 21, dissolved_solids_mg_l: 88, ph: 6.7, source: 'galon' },
  { id: 'botol-jakarta', label: 'Air botol Jakarta', volume_ml: 500, temperature_c: 23, dissolved_solids_mg_l: 118, ph: 7.0, source: 'botol' },
  { id: 'tap-semarang', label: 'Air ledeng Semarang', volume_ml: 500, temperature_c: 31, dissolved_solids_mg_l: 402, ph: 7.6, source: 'PDAM' },
  { id: 'hujan-medan', label: 'Hujan Medan', volume_ml: 500, temperature_c: 26, dissolved_solids_mg_l: 25, ph: 6.1, source: 'gentong' },
  { id: 'sumur-bandung', label: 'Air sumur Bandung', volume_ml: 500, temperature_c: 24, dissolved_solids_mg_l: 540, ph: 7.0, source: 'sumur' },
  { id: 'galon-surabaya', label: 'Air galon Surabaya', volume_ml: 500, temperature_c: 20, dissolved_solids_mg_l: 74, ph: 6.6, source: 'galon' },
  { id: 'botol-semarang', label: 'Air botol Semarang', volume_ml: 500, temperature_c: 28, dissolved_solids_mg_l: 131, ph: 7.1, source: 'botol' },
  { id: 'tap-bali', label: 'Air ledeng Bali', volume_ml: 500, temperature_c: 27, dissolved_solids_mg_l: 289, ph: 7.3, source: 'PDAM' },
  { id: 'hujan-bali', label: 'Hujan Bali', volume_ml: 500, temperature_c: 25, dissolved_solids_mg_l: 15, ph: 5.5, source: 'gentong' },
  { id: 'sumur-surabaya', label: 'Air sumur Surabaya', volume_ml: 500, temperature_c: 30, dissolved_solids_mg_l: 680, ph: 6.9, source: 'sumur' },
  { id: 'galon-medan', label: 'Air galon Medan', volume_ml: 500, temperature_c: 22, dissolved_solids_mg_l: 102, ph: 6.8, source: 'galon' }
];

function readSamples(): Sample[] {
  const candidates = [
    path.join(process.cwd(), '..', 'input', 'samples.json'),
    path.join(process.cwd(), '..', 'sandbox', 'input', 'samples.json'),
    path.join(process.cwd(), 'input', 'samples.json'),
    '/input/samples.json',
    '/sandbox/input/samples.json'
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
        return Array.isArray(parsed) ? parsed : parsed.samples;
      }
    } catch {
      // try next candidate
    }
  }
  console.error('samples loaded from inline fallback');
  const parsed = JSON.parse(JSON.stringify(SAMPLES_DATA));
  return Array.isArray(parsed) ? parsed : parsed.samples;
}

function classify(s: Sample): string {
  const ds = s.dissolved_solids_mg_l;
  if (ds < 50) return 'very soft';
  if (ds < 150) return 'soft';
  if (ds < 500) return 'moderate';
  if (ds < 700) return 'hard';
  return 'very hard';
}

function density(s: Sample): number {
  const base = 1000 + s.dissolved_solids_mg_l / 1000;
  const tempAdj = -(s.temperature_c - 4) * 0.0002;
  return Math.round((base * (1 + tempAdj)) * 1000) / 1000;
}

function main(): void {
  const samples = readSamples();
  const outDir = '/output';
  try { fs.mkdirSync(outDir, { recursive: true }); } catch {}
  const report = {
    question: 'Apakah semua air sama?',
    answer: 'Tidak — air berbeda padat terlarut, suhu, dan pHnya.',
    count: samples.length,
    samples: samples.map((s) => ({
      id: s.id,
      label: s.label,
      classification: classify(s),
      density_kg_per_m3: density(s)
    }))
  };
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
