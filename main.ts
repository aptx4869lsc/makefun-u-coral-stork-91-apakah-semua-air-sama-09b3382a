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

interface Classification {
  id: string;
  label: string;
  category: string;
  density_g_ml: number;
  verdict: string;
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
    dissolved_solids_mg_l: 38,
    ph: 5.6,
    source: 'BASARNAS'
  },
  {
    id: 'tap-surabaya',
    label: 'Air ledeng Surabaya',
    volume_ml: 1000,
    temperature_c: 30,
    dissolved_solids_mg_l: 428,
    ph: 7.4,
    source: 'PDAM'
  },
  {
    id: 'well-bogor',
    label: 'Sumur Bogor',
    volume_ml: 750,
    temperature_c: 26,
    dissolved_solids_mg_l: 610,
    ph: 7.1,
    source: 'PDAM'
  },
  {
    id: 'rain-yogyakarta',
    label: 'Hujan Yogyakarta',
    volume_ml: 250,
    temperature_c: 22,
    dissolved_solids_mg_l: 21,
    ph: 5.9,
    source: 'BMKG'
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
    id: 'river-muara',
    label: 'Sungai Muara',
    volume_ml: 2000,
    temperature_c: 27,
    dissolved_solids_mg_l: 742,
    ph: 8.0,
    source: 'PSDA'
  },
  {
    id: 'rain-surabaya',
    label: 'Hujan Surabaya',
    volume_ml: 400,
    temperature_c: 25,
    dissolved_solids_mg_l: 44,
    ph: 5.7,
    source: 'BMKG'
  },
  {
    id: 'tap-makassar',
    label: 'Air ledeng Makassar',
    volume_ml: 600,
    temperature_c: 31,
    dissolved_solids_mg_l: 389,
    ph: 7.5,
    source: 'PDAM'
  },
  {
    id: 'well-tangerang',
    label: 'Sumur Tangerang',
    volume_ml: 800,
    temperature_c: 28,
    dissolved_solids_mg_l: 588,
    ph: 7.0,
    source: 'PDAM'
  },
  {
    id: 'rain-medan',
    label: 'Hujan Medan',
    volume_ml: 300,
    temperature_c: 23,
    dissolved_solids_mg_l: 29,
    ph: 6.1,
    source: 'BMKG'
  },
  {
    id: 'tap-bandung',
    label: 'Air ledeng Bandung',
    volume_ml: 500,
    temperature_c: 26,
    dissolved_solids_mg_l: 301,
    ph: 7.2,
    source: 'PDAM'
  }
];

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
        const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8'));
        return Array.isArray(parsed) ? parsed : parsed.samples;
      }
    } catch {
      // try the next candidate
    }
  }

  const parsed = JSON.parse(SAMPLES_DATA);
  process.stderr.write('samples loaded from inline fallback\n');
  return Array.isArray(parsed) ? parsed : parsed.samples;
}

function classify(sample: Sample): Classification {
  const solids = sample.dissolved_solids_mg_l;
  let category: string;
  if (solids < 60) {
    category = 'soft';
  } else if (solids < 180) {
    category = 'moderate';
  } else if (solids < 600) {
    category = 'hard';
  } else {
    category = 'very-hard';
  }

  const density = 1 + (solids / 1000) / 1000 - (sample.temperature_c - 4) * 0.0002;
  const verdict = density > 1.001 ? 'tidak sama' : 'mendekati sama';

  return {
    id: sample.id,
    label: sample.label,
    category,
    density_g_ml: Math.round(density * 1e6) / 1e6,
    verdict
  };
}

function main(): void {
  const samples = readSamples();
  const results = samples.map(classify);
  const report = {
    question: 'Apakah semua air sama?',
    count: results.length,
    results
  };

  const outDir = '/output';
  try {
    fs.mkdirSync(outDir, { recursive: true });
  } catch {
    // /output may already exist
  }

  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
