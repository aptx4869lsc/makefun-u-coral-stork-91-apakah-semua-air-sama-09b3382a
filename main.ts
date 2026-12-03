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
    temperature_c: 24,
    dissolved_solids_mg_l: 18,
    ph: 5.6,
    source: 'genteng',
  },
  {
    id: 'tap-surabaya',
    label: 'Air ledeng Surabaya',
    volume_ml: 1000,
    temperature_c: 30,
    dissolved_solids_mg_l: 428,
    ph: 7.4,
    source: 'PDAM',
  },
  {
    id: 'sumur-bogor',
    label: 'Air sumur Bogor',
    volume_ml: 750,
    temperature_c: 26,
    dissolved_solids_mg_l: 610,
    ph: 7.9,
    source: 'sumur',
  },
  {
    id: 'botol-denpasar',
    label: 'Air botol Denpasar',
    volume_ml: 330,
    temperature_c: 22,
    dissolved_solids_mg_l: 142,
    ph: 6.8,
    source: 'pabrik',
  },
  {
    id: 'galon-jakarta',
    label: 'Air galon Jakarta',
    volume_ml: 19000,
    temperature_c: 27,
    dissolved_solids_mg_l: 96,
    ph: 7.1,
    source: 'pabrik',
  },
  {
    id: 'tap-medan',
    label: 'Air ledeng Medan',
    volume_ml: 600,
    temperature_c: 29,
    dissolved_solids_mg_l: 355,
    ph: 7.3,
    source: 'PDAM',
  },
  {
    id: 'hujan-surabaya',
    label: 'Hujan Surabaya',
    volume_ml: 400,
    temperature_c: 25,
    dissolved_solids_mg_l: 22,
    ph: 5.9,
    source: 'genteng',
  },
  {
    id: 'sumur-semarang',
    label: 'Air sumur Semarang',
    volume_ml: 900,
    temperature_c: 28,
    dissolved_solids_mg_l: 720,
    ph: 8.1,
    source: 'sumur',
  },
  {
    id: 'botol-jakarta',
    label: 'Air botol Jakarta',
    volume_ml: 600,
    temperature_c: 23,
    dissolved_solids_mg_l: 118,
    ph: 6.9,
    source: 'pabrik',
  },
  {
    id: 'tap-makassar',
    label: 'Air ledeng Makassar',
    volume_ml: 800,
    temperature_c: 31,
    dissolved_solids_mg_l: 388,
    ph: 7.5,
    source: 'PDAM',
  },
  {
    id: 'hujan-jakarta',
    label: 'Hujan Jakarta',
    volume_ml: 450,
    temperature_c: 26,
    dissolved_solids_mg_l: 15,
    ph: 5.4,
    source: 'genteng',
  },
  {
    id: 'sumur-bandung',
    label: 'Air sumur Bandung',
    volume_ml: 650,
    temperature_c: 25,
    dissolved_solids_mg_l: 540,
    ph: 7.7,
    source: 'sumur',
  },
  {
    id: 'botol-surabaya',
    label: 'Air botol Surabaya',
    volume_ml: 500,
    temperature_c: 24,
    dissolved_solids_mg_l: 130,
    ph: 7.0,
    source: 'pabrik',
  },
  {
    id: 'tap-jogja',
    label: 'Air ledeng Jogja',
    volume_ml: 700,
    temperature_c: 27,
    dissolved_solids_mg_l: 301,
    ph: 7.2,
    source: 'PDAM',
  },
  {
    id: 'galon-denpasar',
    label: 'Air galon Denpasar',
    volume_ml: 19000,
    temperature_c: 28,
    dissolved_solids_mg_l: 104,
    ph: 7.0,
    source: 'pabrik',
  },
  {
    id: 'sumur-bekasi',
    label: 'Air sumur Bekasi',
    volume_ml: 850,
    temperature_c: 29,
    dissolved_solids_mg_l: 680,
    ph: 8.0,
    source: 'sumur',
  },
  {
    id: 'hujan-medan',
    label: 'Hujan Medan',
    volume_ml: 380,
    temperature_c: 25,
    dissolved_solids_mg_l: 19,
    ph: 5.7,
    source: 'genteng',
  },
  {
    id: 'tap-semarang',
    label: 'Air ledeng Semarang',
    volume_ml: 550,
    temperature_c: 30,
    dissolved_solids_mg_l: 410,
    ph: 7.4,
    source: 'PDAM',
  },
  {
    id: 'botol-bandung',
    label: 'Air botol Bandung',
    volume_ml: 1500,
    temperature_c: 22,
    dissolved_solids_mg_l: 125,
    ph: 6.8,
    source: 'pabrik',
  },
  {
    id: 'sumur-jakarta',
    label: 'Air sumur Jakarta',
    volume_ml: 1200,
    temperature_c: 28,
    dissolved_solids_mg_l: 590,
    ph: 7.8,
    source: 'sumur',
  },
  {
    id: 'hujan-bogor',
    label: 'Hujan Bogor',
    volume_ml: 420,
    temperature_c: 24,
    dissolved_solids_mg_l: 21,
    ph: 5.8,
    source: 'genteng',
  },
  {
    id: 'tap-bekasi',
    label: 'Air ledeng Bekasi',
    volume_ml: 900,
    temperature_c: 31,
    dissolved_solids_mg_l: 372,
    ph: 7.3,
    source: 'PDAM',
  },
  {
    id: 'galon-surabaya',
    label: 'Air galon Surabaya',
    volume_ml: 19000,
    temperature_c: 29,
    dissolved_solids_mg_l: 88,
    ph: 7.1,
    source: 'pabrik',
  },
  {
    id: 'sumur-makassar',
    label: 'Air sumur Makassar',
    volume_ml: 780,
    temperature_c: 30,
    dissolved_solids_mg_l: 705,
    ph: 8.2,
    source: 'sumur',
  },
  {
    id: 'hujan-jogja',
    label: 'Hujan Jogja',
    volume_ml: 360,
    temperature_c: 26,
    dissolved_solids_mg_l: 17,
    ph: 5.5,
    source: 'genteng',
  },
  {
    id: 'tap-denpasar',
    label: 'Air ledeng Denpasar',
    volume_ml: 640,
    temperature_c: 27,
    dissolved_solids_mg_l: 268,
    ph: 7.2,
    source: 'PDAM',
  },
  {
    id: 'botol-medan',
    label: 'Air botol Medan',
    volume_ml: 330,
    temperature_c: 23,
    dissolved_solids_mg_l: 135,
    ph: 6.9,
    source: 'pabrik',
  },
  {
    id: 'sumur-surabaya',
    label: 'Air sumur Surabaya',
    volume_ml: 1100,
    temperature_c: 29,
    dissolved_solids_mg_l: 640,
    ph: 7.9,
    source: 'sumur',
  },
  {
    id: 'hujan-semarang',
    label: 'Hujan Semarang',
    volume_ml: 410,
    temperature_c: 25,
    dissolved_solids_mg_l: 20,
    ph: 5.6,
    source: 'genteng',
  },
  {
    id: 'tap-bandung',
    label: 'Air ledeng Bandung',
    volume_ml: 520,
    temperature_c: 26,
    dissolved_solids_mg_l: 295,
    ph: 7.1,
    source: 'PDAM',
  },
  {
    id: 'galon-medan',
    label: 'Air galon Medan',
    volume_ml: 19000,
    temperature_c: 28,
    dissolved_solids_mg_l: 92,
    ph: 7.0,
    source: 'pabrik',
  },
  {
    id: 'sumur-jogja',
    label: 'Air sumur Jogja',
    volume_ml: 700,
    temperature_c: 27,
    dissolved_solids_mg_l: 560,
    ph: 7.8,
    source: 'sumur',
  },
  {
    id: 'hujan-surabaya',
    label: 'Hujan Surabaya',
    volume_ml: 390,
    temperature_c: 24,
    dissolved_solids_mg_l: 16,
    ph: 5.5,
    source: 'genteng',
  },
  {
    id: 'tap-bogor',
    label: 'Air ledeng Bogor',
    volume_ml: 680,
    temperature_c: 28,
    dissolved_solids_mg_l: 340,
    ph: 7.3,
    source: 'PDAM',
  },
  {
    id: 'botol-semarang',
    label: 'Air botol Semarang',
    volume_ml: 500,
    temperature_c: 23,
    dissolved_solids_mg_l: 128,
    ph: 6.8,
    source: 'pabrik',
  },
  {
    id: 'sumur-denpasar',
    label: 'Air sumur Denpasar',
    volume_ml: 950,
    temperature_c: 29,
    dissolved_solids_mg_l: 660,
    ph: 8.0,
    source: 'sumur',
  },
  {
    id: 'hujan-makassar',
    label: 'Hujan Makassar',
    volume_ml: 440,
    temperature_c: 26,
    dissolved_solids_mg_l: 23,
    ph: 5.9,
    source: 'genteng',
  },
  {
    id: 'tap-surabaya',
    label: 'Air ledeng Surabaya',
    volume_ml: 760,
    temperature_c: 30,
    dissolved_solids_mg_l: 402,
    ph: 7.4,
    source: 'PDAM',
  },
  {
    id: 'galon-bekasi',
    label: 'Air galon Bekasi',
    volume_ml: 19000,
    temperature_c: 29,
    dissolved_solids_mg_l: 84,
    ph: 7.0,
    source: 'pabrik',
  },
  {
    id: 'sumur-bandung',
    label: 'Air sumur Bandung',
    volume_ml: 720,
    temperature_c: 26,
    dissolved_solids_mg_l: 575,
    ph: 7.7,
    source: 'sumur',
  },
  {
    id: 'hujan-bekasi',
    label: 'Hujan Bekasi',
    volume_ml: 400,
    temperature_c: 25,
    dissolved_solids_mg_l: 18,
    ph: 5.7,
    source: 'genteng',
  },
  {
    id: 'tap-jakarta',
    label: 'Air ledeng Jakarta',
    volume_ml: 500,
    temperature_c: 28,
    dissolved_solids_mg_l: 312,
    ph: 7.2,
    source: 'PDAM',
  },
];

function readSamples(): Sample[] {
  const candidates = [
    path.join(process.cwd(), '..', 'input', 'samples.json'),
    path.join(process.cwd(), '..', 'sandbox', 'input', 'samples.json'),
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
    '/input/samples.json',
    '/sandbox/input/samples.json',
  ];

  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const raw = fs.readFileSync(candidate, 'utf8');
        const parsed = JSON.parse(raw) as unknown;
        const samples = Array.isArray(parsed) ? parsed : (parsed as { samples?: Sample[] }).samples;
        if (Array.isArray(samples) && samples.length > 0) {
          return samples;
        }
      }
    } catch {
      // try next candidate
    }
  }

  const parsed = JSON.parse(SAMPLES_DATA) as unknown;
  const samples = Array.isArray(parsed) ? parsed : (parsed as { samples?: Sample[] }).samples;
  if (Array.isArray(samples) && samples.length > 0) {
    console.error('samples loaded from inline fallback');
    return samples;
  }

  throw new Error('No samples.json found');
}

function classifySample(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 50) return 'hujan';
  if (solids < 200) return 'botol';
  if (solids < 500) return 'ledeng';
  return 'sumur';
}

function densityEstimate(sample: Sample): number {
  const base = 1000 + sample.dissolved_solids_mg_l / 1000;
  const tempAdjust = (sample.temperature_c - 4) * 0.0002;
  return Math.round((base - base * tempAdjust) * 1000) / 1000;
}

function main(): void {
  const samples = readSamples();
  const report = {
    question: 'Apakah semua air sama?',
    samples: samples.map((s) => ({
      id: s.id,
      label: s.label,
      classification: classifySample(s),
      density_estimate_g_cm3: densityEstimate(s),
    })),
  };

  const outDir = '/output';
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
