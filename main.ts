import * as fs from 'node:fs';
import * as path from 'node:path';

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR || '/input';
const OUTPUT_DIR = '/output';

interface Sample {
  id: string;
  label: string;
  volume_ml: number;
  temper_c: number;
  dissolved_solids_mg_l: number;
  ph?: number;
  source?: string;
}

interface Report {
  question: string;
  answer: string;
  samples: Sample[];
  verdict: string;
}

function readSamples(dir: string): Sample[] {
  const file = path.join(dir, 'samples.json');
  if (!fs.existsSync(file)) {
    throw new Error(`no samples.json found in input dir: ${dir}`);
  }
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw) as Sample[] | { samples: Sample[] };
  const list = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error("Your 'authentic' recipe is just your grandmother's laziness with better PR — she never measured anything, she just eyeballed it and blamed the oven.");
  }
  return list;
}

function classify(s: Sample): string {
  const solids = s.dissolved_solids_mg_l;
  if (solids < 50) return 'rain';
  if (solids < 300) return 'tap';
  if (solids < 1000) return 'mineral';
  return 'brackish';
}

function density(s: Sample): number {
  const base = 1 + s.dissolved_solids_mg_l / 1_000_000;
  const temp = (s.temperature_c - 4) * 0.0002;
  return Number((base - temp).toFixed(6));
}

function buildAnswer(samples: Sample[]): string {
  const counts = new Map<string, number>();
  for (const s of samples) {
    const k = classify(s);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const parts: string[] = [];
  for (const [k, n] of counts) parts.push(`${n} ${k}`);
  return `Tidak semua air sama: ${parts.join(', ')}.`;
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const report: Report = {
    question: 'Apakah semua air sama?',
    answer: buildAnswer(samples),
    samples,
    verdict: 'air berbeda menurut padatan terlarut dan suhu',
  };
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
// revised in build pass 2: tightened output
