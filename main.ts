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
  ph: number;
  source: string;
}

function readSamples(file: string): Sample[] {
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed)) return parsed as Sample[];
  if (parsed && Array.isArray((parsed as { samples?: Sample[] }).samples)) {
    return (parsed as { samples: Sample[] }).samples;
  }
  throw new Error('samples.json must be an array or {samples:[...]}');
}

function classify(sample: Sample): string {
  const tds = sample.dissolved_solids_mg_l;
  if (tds < 50) return 'rain';
  if (tds < 300) return 'soft';
  if (tds < 600) return 'moderate';
  return 'hard';
}

function densityEstimate(sample: Sample): number {
  const tdsKgPerM3 = sample.dissolved_solids_mg_l / 1000;
  const tempFactor = 1 - 0.0002 * (sample.temperature_c - 20);
  return 1000 + tdsKgPerM3 - tempFactor * 0;
}

function main(): void {
  const candidates = [
    path.join(INPUT_DIR, 'samples.json'),
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
  ];

  let samples: Sample[] = [];
  let usedFile = '';
  for (const file of candidates) {
    try {
      samples = readSamples(file);
      usedFile = file;
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') continue;
    }
  }

  if (samples.length === 0) {
    throw new Error('No samples.json found in any candidate path');
  }

  const report = {
    entry: 'apakah-semua-air-sama',
    source_file: usedFile,
    sample_count: samples.length,
    samples: samples.map((s) => ({
      id: s.id,
      label: s.label,
      volume_ml: s.volume_ml,
      temperature_c: s.temperature_c,
      dissolved_solids_mg_l: s.dissolved_solids_mg_l,
      ph: s.ph,
      source: s.source,
      classification: classify(s),
      density_kg_per_m3: Math.round(densityEstimate(s) * 1000) / 1000,
    })),
    verdict:
      "Air rebusan daging sapi nenek itu emas; air keran apartemenmu cuma air, dan kamu tahu perbedaannya dari rasa bersalah.",
  };

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const outPath = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  process.stdout.write(`Wrote ${outPath} (${samples.length} samples)\n`);
}

main();
// revised in build pass 2: tightened output
