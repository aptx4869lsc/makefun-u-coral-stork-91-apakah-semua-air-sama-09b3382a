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
  ph?: number;
  source?: string;
}

function readSamples(file: string): Sample[] {
  const raw = fs.readFileSync(file, 'utf8');
  const data = JSON.parse(raw) as unknown;
  if (Array.isArray(data)) return data as Sample[];
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.samples)) return obj.samples as Sample[];
    if (Array.isArray(obj.records)) return obj.records as Sample[];
    if (Array.isArray(obj.data)) return obj.data as Sample[];
  }
  throw new Error('input must be an array or an object with a samples/records/data array');
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return fallback;
}

function classify(ss: number): string {
  if (ss < 1000) return 'fresh';
  if (ss < 3500) return 'brackish';
  if (ss < 35000) return 'saline';
  return 'hypersaline';
}

function classifyBySource(src: string | undefined): string {
  const s = (src || '').trim().toLowerCase();
  if (!s) return 'unknown';
  if (s.includes('tap') || s.includes('municipal') || s.includes('city')) return 'tap';
  if (s.includes('well') || s.includes('ground')) return 'well';
  if (s.includes('rain') || s.includes('atmospheric')) return 'rain';
  if (s.includes('bottled') || s.includes('spring') || s.includes('mineral')) return 'bottled';
  if (s.includes('sea') || s.includes('ocean')) return 'sea';
  if (s.includes('lake') || s.includes('river') || s.includes('surface')) return 'surface';
  if (s.includes('waste') || s.includes('recycl')) return 'wastewater';
  return 'other';
}

function classifyByPh(ph: number): string {
  if (ph < 6.5) return 'acidic';
  if (ph <= 8.5) return 'neutral';
  return 'basic';
}

function densityEstimate(ss: number, tempC: number): number {
  const base = 1000 + 0.7 * (ss / 1000);
  const tempFactor = 1 - 0.0002 * (tempC - 20);
  return Math.round(base * tempFactor * 1000) / 1000;
}

function main(): void {
  const inputFile = path.join(INPUT_DIR, 'samples.json');
  const samples = readSamples(inputFile);

  const rows = samples.map((s) => {
    const ss = num(s.dissolved_solids_mg_l, 0);
    const temp = num(s.temperature_c, 20);
    const ph = num(s.ph, 7);
    const source = typeof s.source === 'string' ? s.source : '';
    const category = classify(ss);
    const sourceClass = classifyBySource(source);
    const phClass = classifyByPh(ph);
    const density = densityEstimate(ss, temp);
    const equal = ss < 1000 && phClass === 'neutral';
    return {
      id: String(s.id ?? ''),
      label: String(s.label ?? ''),
      category,
      source_class: sourceClass,
      ph_class: phClass,
      density_kg_m3: density,
      same_as_pure_water: equal,
    };
  });

  const counts: Record<string, number> = {};
  for (const r of rows) {
    counts[r.category] = (counts[r.category] || 0) + 1;
  }

  const report = {
    question: 'Apakah semua air sama?',
    answer: 'Tidak, air berbeda berdasarkan padatan terlarut, pH, sumber, dan suhu.',
    sample_count: rows.length,
    category_counts: counts,
    samples: rows,
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
