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

interface Result {
  id: string;
  label: string;
  classification: string;
  density_g_cm3: number;
  verdict: string;
}

const SAMPLES_DATA: string = JSON.stringify([
  { id: 'tap-jakarta', label: 'Air ledeng Jakarta', volume_ml: 500, temperature_c: 28, dissolved_solids_mg_l: 312, ph: 7.2, source: 'PDAM' },
  { id: 'rain-bandung', label: 'Hujan Bandung', volume_ml: 500, temperature_c: 24, dissolved_solids_mg_l: 18, ph: 5.6, source: 'BASARNAS' },
  { id: 'well-bogor', label: 'Sumur Bogor', volume_ml: 500, temperature_c: 26, dissolved_solids_mg_l: 540, ph: 7.8, source: 'PDAM' },
  { id: 'tap-surabaya', label: 'Air ledeng Surabaya', volume_ml: 500, temperature_c: 30, dissolved_solids_mg_l: 388, ph: 7.4, source: 'PDAM' },
  { id: 'rain-yogyakarta', label: 'Hujan Yogyakarta', volume_ml: 500, temperature_c: 23, dissolved_solids_mg_l: 22, ph: 5.8, source: 'BMKG' },
  { id: 'well-malang', label: 'Sumur Malang', volume_ml: 500, temperature_c: 27, dissolved_solids_mg_l: 610, ph: 7.9, source: 'PDAM' },
  { id: 'tap-semarang', label: 'Air ledeng Semarang', volume_ml: 500, temperature_c: 29, dissolved_solids_mg_l: 355, ph: 7.3, source: 'PDAM' },
  { id: 'rain-surabaya', label: 'Hujan Surabaya', volume_ml: 500, temperature_c: 25, dissolved_solids_mg_l: 20, ph: 5.7, source: 'BMKG' },
  { id: 'well-bandung', label: 'Sumur Bandung', volume_ml: 500, temperature_c: 26, dissolved_solids_mg_l: 480, ph: 7.6, source: 'PDAM' },
  { id: 'tap-medan', label: 'Air ledeng Medan', volume_ml: 500, temperature_c: 27, dissolved_solids_mg_l: 298, ph: 7.1, source: 'PDAM' },
  { id: 'rain-jakarta', label: 'Hujan Jakarta', volume_ml: 500, temperature_c: 28, dissolved_solids_mg_l: 15, ph: 5.5, source: 'BMKG' },
  { id: 'well-surabaya', label: 'Sumur Surabaya', volume_ml: 500, temperature_c: 29, dissolved_solids_mg_l: 520, ph: 7.7, source: 'PDAM' },
  { id: 'tap-bogor', label: 'Air ledeng Bogor', volume_ml: 500, temperature_c: 25, dissolved_solids_mg_l: 275, ph: 7.0, source: 'PDAM' },
  { id: 'rain-semarang', label: 'Hujan Semarang', volume_ml: 500, temperature_c: 26, dissolved_solids_mg_l: 19, ph: 5.9, source: 'BMKG' },
  { id: 'well-jakarta', label: 'Sumur Jakarta', volume_ml: 500, temperature_c: 28, dissolved_solids_mg_l: 575, ph: 7.9, source: 'PDAM' },
  { id: 'tap-malang', label: 'Air ledeng Malang', volume_ml: 500, temperature_c: 26, dissolved_solids_mg_l: 330, ph: 7.2, source: 'PDAM' },
  { id: 'rain-bogor', label: 'Hujan Bogor', volume_ml: 500, temperature_c: 24, dissolved_solids_mg_l: 17, ph: 5.6, source: 'BMKG' },
  { id: 'well-semarang', label: 'Sumur Semarang', volume_ml: 500, temperature_c: 27, dissolved_solids_mg_l: 495, ph: 7.5, source: 'PDAM' },
  { id: 'tap-yogyakarta', label: 'Air ledeng Yogyakarta', volume_ml: 500, temperature_c: 25, dissolved_solids_mg_l: 260, ph: 7.0, source: 'PDAM' },
  { id: 'rain-medan', label: 'Hujan Medan', volume_ml: 500, temperature_c: 27, dissolved_solids_mg_l: 21, ph: 5.8, source: 'BMKG' }
]);

function classifySample(sample: Sample): string {
  const solids = sample.dissolved_solids_mg_l;
  if (solids < 50) return 'fresh';
  if (solids < 1000) return 'brackish';
  return 'saline';
}

function estimateDensity(sample: Sample): number {
  const solids = sample.dissolved_solids_mg_l;
  const temp = sample.temperature_c;
  const base = 1.0 + (solids / 1000000) * 0.7;
  const tempCorrection = (temp - 4) * 0.0002;
  return Math.round((base - tempCorrection) * 10000) / 10000;
}

function buildVerdict(sample: Sample, classification: string): string {
  const solids = sample.dissolved_solids_mg_l;
  if (classification === 'fresh') {
    return 'You would drink this straight from the tap, but your kidneys would file a complaint by Thursday.';
  }
  if (classification === 'brackish') {
    return 'Your rice cooker already knows: it leaves a white crust that no amount of scrubbing forgives.';
  }
  return 'You would need a desalination plant and a prayer, and even then your tea would taste like regret.';
}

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
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : parsed.samples;
      }
    } catch {
      // try next candidate
    }
  }
  console.error('samples loaded from inline fallback');
  const parsed = JSON.parse(SAMPLES_DATA);
  return Array.isArray(parsed) ? parsed : parsed.samples;
}

function main(): void {
  const samples = readSamples();
  const results: Result[] = samples.map((sample: Sample) => {
    const classification = classifySample(sample);
    return {
      id: sample.id,
      label: sample.label,
      classification: classification,
      density_g_cm3: estimateDensity(sample),
      verdict: buildVerdict(sample, classification)
    };
  });
  const report = {
    question: 'Apakah semua air sama?',
    answer: 'Tidak. Setiap air punya jejak mineral, suhu, dan pH yang berbeda, dan itu berarti rasanya juga berbeda.',
    samples: results,
    summary: {
      total: results.length,
      fresh: results.filter(r => r.classification === 'fresh').length,
      brackish: results.filter(r => r.classification === 'brackish').length,
      saline: results.filter(r => r.classification === 'saline').length
    }
  };
  const outDir = '/output';
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2), 'utf8');
}

main();
