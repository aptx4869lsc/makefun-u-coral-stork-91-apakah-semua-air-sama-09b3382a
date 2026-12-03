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

interface Report {
  question: string;
  answer: string;
  verdict: string;
  samples: Sample[];
  classification: Record<string, string>;
  density: Record<string, number>;
  ranking: string[];
  winner: string;
  loser: string;
  spread_mg_l: number;
  spread_density: number;
  note: string;
}

const SAMPLES_DATA = [
  {
    id: 'tap-jakarta',
    label: 'Air ledeng Jakarta',
    volume_ml: 500,
    temperature_c: 28,
    dissolved_solids_mg_l: 312,
    ph: 7.2,
    source: 'PDAM'
  },
  {
    id: 'rain-bandung',
    label: 'Hujan Bandung',
    volume_ml: 500,
    temperature_c: 24,
    dissolved_solids_mg_l: 18,
    ph: 6.1,
    source: 'gentong'
  },
  {
    id: 'tap-surabaya',
    label: 'Air ledeng Surabaya',
    volume_ml: 500,
    temperature_c: 30,
    dissolved_solids_mg_l: 428,
    ph: 7.4,
    source: 'PDAM'
  },
  {
    id: 'well-bogor',
    label: 'Sumur Bogor',
    volume_ml: 500,
    temperature_c: 26,
    dissolved_solids_mg_l: 610,
    ph: 7.0,
    source: 'sumur'
  },
  {
    id: 'rain-yogyakarta',
    label: 'Hujan Yogyakarta',
    volume_ml: 500,
    temperature_c: 23,
    dissolved_solids_mg_l: 22,
    ph: 6.3,
    source: 'gentong'
  },
  {
    id: 'tap-semarang',
    label: 'Air ledeng Semarang',
    volume_ml: 500,
    temperature_c: 29,
    dissolved_solids_mg_l: 355,
    ph: 7.3,
    source: 'PDAM'
  },
  {
    id: 'well-malang',
    label: 'Sumur Malang',
    volume_ml: 500,
    temperature_c: 25,
    dissolved_solids_mg_l: 702,
    ph: 7.1,
    source: 'sumur'
  },
  {
    id: 'rain-surabaya',
    label: 'Hujan Surabaya',
    volume_ml: 500,
    temperature_c: 27,
    dissolved_solids_mg_l: 15,
    ph: 6.0,
    source: 'gentong'
  },
  {
    id: 'tap-bandung',
    label: 'Air ledeng Bandung',
    volume_ml: 500,
    temperature_c: 22,
    dissolved_solids_mg_l: 205,
    ph: 7.1,
    source: 'PDAM'
  },
  {
    id: 'well-jakarta',
    label: 'Sumur Jakarta',
    volume_ml: 500,
    temperature_c: 28,
    dissolved_solids_mg_l: 845,
    ph: 7.2,
    source: 'sumur'
  },
  {
    id: 'rain-semarang',
    label: 'Hujan Semarang',
    volume_ml: 500,
    temperature_c: 26,
    dissolved_solids_mg_l: 19,
    ph: 6.2,
    source: 'gentong'
  },
  {
    id: 'tap-bogor',
    label: 'Air ledeng Bogor',
    volume_ml: 500,
    temperature_c: 21,
    dissolved_solids_mg_l: 264,
    ph: 7.0,
    source: 'PDAM'
  },
  {
    id: 'well-bandung',
    label: 'Sumur Bandung',
    volume_ml: 500,
    temperature_c: 24,
    dissolved_solids_mg_l: 588,
    ph: 6.9,
    source: 'sumur'
  },
  {
    id: 'rain-malang',
    label: 'Hujan Malang',
    volume_ml: 500,
    temperature_c: 20,
    dissolved_solids_mg_l: 12,
    ph: 5.9,
    source: 'gentong'
  },
  {
    id: 'tap-yogyakarta',
    label: 'Air ledeng Yogyakarta',
    volume_ml: 500,
    temperature_c: 27,
    dissolved_solids_mg_l: 298,
    ph: 7.2,
    source: 'PDAM'
  },
  {
    id: 'well-surabaya',
    label: 'Sumur Surabaya',
    volume_ml: 500,
    temperature_c: 31,
    dissolved_solids_mg_l: 934,
    ph: 7.5,
    source: 'sumur'
  },
  {
    id: 'rain-bogor',
    label: 'Hujan Bogor',
    volume_ml: 500,
    temperature_c: 22,
    dissolved_solids_mg_l: 17,
    ph: 6.4,
    source: 'gentong'
  },
  {
    id: 'tap-malang',
    label: 'Air ledeng Malang',
    volume_ml: 500,
    temperature_c: 25,
    dissolved_solids_mg_l: 341,
    ph: 7.1,
    source: 'PDAM'
  },
  {
    id: 'well-semarang',
    label: 'Sumur Semarang',
    volume_ml: 500,
    temperature_c: 29,
    dissolved_solids_mg_l: 677,
    ph: 7.3,
    source: 'sumur'
  },
  {
    id: 'rain-jakarta',
    label: 'Hujan Jakarta',
    volume_ml: 500,
    temperature_c: 28,
    dissolved_solids_mg_l: 14,
    ph: 6.0,
    source: 'gentong'
  }
];

function readSamples(): Sample[] {
  const candidates = [
    path.join(process.cwd(), '..', 'input', 'samples.json'),
    path.join(process.cwd(), '..', 'sandbox', 'input', 'samples.json'),
    path.join(process.cwd(), 'input', 'samples.json'),
    '/input/samples.json',
    '/sandbox/input/samples.json',
    path.join(process.cwd(), 'samples.json')
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const raw = fs.readFileSync(p, 'utf8');
        const parsed = JSON.parse(raw);
        const arr = Array.isArray(parsed) ? parsed : parsed.samples;
        if (Array.isArray(arr) && arr.length > 0) {
          return arr as Sample[];
        }
      }
    } catch {
      // try the next candidate
    }
  }
  const fallback = JSON.parse(JSON.stringify(SAMPLES_DATA)) as Sample[];
  console.error('samples loaded from inline fallback');
  return fallback;
}

function classify(s: Sample): string {
  const tds = s.dissolved_solids_mg_l;
  if (tds < 50) return 'rain';
  if (tds < 300) return 'soft';
  if (tds < 600) return 'moderate';
  return 'hard';
}

function density(s: Sample): number {
  const tds = s.dissolved_solids_mg_l;
  const temp = s.temperature_c;
  const base = 1.0 + tds / 1_000_000;
  const tempAdj = 1 - (temp - 20) * 0.0002;
  return Math.round((base * tempAdj) * 1e6) / 1e6;
}

function buildReport(samples: Sample[]): Report {
  const classification: Record<string, string> = {};
  const densityMap: Record<string, number> = {};
  for (const s of samples) {
    classification[s.id] = classify(s);
    densityMap[s.id] = density(s);
  }
  const ranking = [...samples].sort((a, b) => {
    const d = density(b) - density(a);
    if (d !== 0) return d;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  }).map(s => s.id);
  const winner = ranking[0];
  const loser = ranking[ranking.length - 1];
  const tdsValues = samples.map(s => s.dissolved_solids_mg_l);
  const spread = Math.max(...tdsValues) - Math.min(...tdsValues);
  const densValues = samples.map(s => density(s));
  const spreadDensity = Math.max(...densValues) - Math.min(...densValues);
  return {
    question: 'Apakah semua air sama?',
    answer: 'Tidak. Air hujan, air ledeng, dan air sumur berbeda berat dan kandungannya.',
    verdict: 'Tidak semua air sama.',
    samples,
    classification,
    density: densityMap,
    ranking,
    winner,
    loser,
    spread_mg_l: spread,
    spread_density: spreadDensity,
    note: "Air keran Jakarta bukan air, itu ujian iman — kamu minum Aqua tapi mandi keran, dan Tuhan tahu mana yang kamu percaya."
  };
}

function main(): void {
  const samples = readSamples();
  const report = buildReport(samples);
  const outDir = '/output';
  try {
    fs.mkdirSync(outDir, { recursive: true });
  } catch {
    // directory may already exist
  }
  const outPath = path.join(outDir, 'report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log('wrote ' + outPath);
}

main();
// revised in build pass 2: tightened output
