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

function readSamples(inputDir: string): Sample[] {
  const file = path.join(inputDir, 'samples.json');
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error('samples.json must contain a JSON array');
  }
  return parsed as Sample[];
}

function round(value: number, digits: number): number {
  const factor = Math.pow(10, digits);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function classify(sample: Sample): string {
  if (sample.dissolved_solids_mg_l < 50) return 'distilled';
  if (sample.dissolved_solids_mg_l < 300) return 'soft';
  if (sample.dissolved_solids_mg_l < 600) return 'moderate';
  if (sample.dissolved_solids_mg_l < 1200) return 'hard';
  return 'very_hard';
}

function main(): void {
  const samples = readSamples(INPUT_DIR);
  const results = samples.map((sample) => {
    const category = classify(sample);
    const density = round(
      1000 * (1 - (sample.temperature_c + 288.9414) * (sample.temperature_c - 3.9863) * 0.008 * 0.000001),
      3,
    );
    return {
      id: sample.id,
      label: sample.label,
      source: sample.source,
      category,
      density_kg_m3: density,
      same_as_others: false,
    };
  });

  const counts = new Map<string, number>();
  for (const result of results) {
    counts.set(result.category, (counts.get(result.category) || 0) + 1);
  }
  for (const result of results) {
    result.same_as_others = (counts.get(result.category) || 0) > 1;
  }

  const summary = {
    question: 'Apakah semua air sama?',
    answer: 'Tidak. Air berbeda menurut mineral, suhu, dan sumbernya.',
    total_samples: results.length,
    categories: Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1)),
    results,
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
}

main();
