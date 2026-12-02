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

function readJson(file: string): any {
  const raw = fs.readFileSync(file, 'utf8');
  return JSON.parse(raw);
}

function isPlainObject(v: any): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function asNumber(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function asString(v: unknown): string | null {
  if (typeof v === 'string' && v.length > 0) return v;
  return null;
}

function classifyTDS(tds: number): string {
  if (tds < 300) return 'fresh';
  if (tds <= 1000) return 'moderate';
  return 'high';
}

function classifyPH(ph: number): string {
  if (ph < 6.5) return 'acidic';
  if (ph <= 8.5) return 'neutral';
  return 'basic';
}

function classifySource(src: string): string {
  const s = src.toLowerCase();
  if (s.includes('tap')) return 'tap';
  if (s.includes('bottle') || s.includes('mineral')) return 'bottled';
  if (s.includes('well')) return 'well';
  if (s.includes('sea') || s.includes('ocean')) return 'seawater';
  if (s.includes('rain') || s.includes('distill')) return 'distilled';
  return 'other';
}

function classifySample(s: Sample): string {
  const tdsClass = classifyTDS(s.dissolved_solids_mg_l);
  const phClass = classifyPH(s.ph);
  const srcClass = classifySource(s.source);
  return [tdsClass, phClass, srcClass].join('/');
}

function densityEstimate(s: Sample): number {
  const t = s.temperature_c;
  const tds = s.dissolved_solids_mg_l;
  const base = 999.842594 + 6.793952e-2 * t - 9.095290e-3 * t * t
    + 1.001685e-4 * t * t * t - 1.120083e-6 * t * t * t * t
    + 6.536332e-9 * t * t * t * t * t;
  const correction = tds / 1000 * 0.7;
  return Math.round((base + correction) * 1e6) / 1e6;
}

function buildReport(samples: Sample[]) {
  const rows = samples.map((s) => {
    const tdsClass = classifyTDS(s.dissolved_solids_mg_l);
    const phClass = classifyPH(s.ph);
    const srcClass = classifySource(s.source);
    return {
      id: s.id,
      label: s.label,
      volume_ml: s.volume_ml,
      temperature_c: s.temperature_c,
      dissolved_solids_mg_l: s.dissolved_solids_mg_l,
      ph: s.ph,
      source: s.source,
      tds_class: tdsClass,
      ph_class: phClass,
      source_class: srcClass,
      classification: classifySample(s),
      density_kg_m3: densityEstimate(s),
    };
  });

  const counts: Record<string, number> = {};
  for (const r of rows) {
    counts[r.classification] = (counts[r.classification] || 0) + 1;
  }
  const classification_counts = {};
  for (const key of Object.keys(counts).sort()) {
    classification_counts[key] = counts[key];
  }

  const totalVolume = rows.reduce((acc, r) => acc + r.volume_ml, 0);
  const avgTDS = rows.length
    ? rows.reduce((acc, r) => acc + r.dissolved_solids_mg_l, 0) / rows.length
    : 0;
  const avgDensity = rows.length
    ? rows.reduce((acc, r) => acc + r.density_kg_m3, 0) / rows.length
    : 0;

  return {
    sample_count: rows.length,
    total_volume_ml: Math.round(totalVolume * 1e6) / 1e6,
    average_dissolved_solids_mg_l: Math.round(avgTDS * 1e6) / 1e6,
    average_density_kg_m3: Math.round(avgDensity * 1e6) / 1e6,
    classification_counts,
    samples: rows,
  };
}

function main(): void {
  const inputFile = path.join(INPUT_DIR, 'samples.json');
  const data = readJson(inputFile);
  const rawSamples = Array.isArray(data) ? data : data.samples;
  if (!Array.isArray(rawSamples)) {
    throw new Error('samples.json must contain an array of samples');
  }

  const samples: Sample[] = [];
  for (const item of rawSamples) {
    if (!isPlainObject(item)) continue;
    const id = asString(item.id);
    const label = asString(item.label) || '';
    const volume = asNumber(item.volume_ml);
    const temp = asNumber(item.temperature_c);
    const tds = asNumber(item.dissolved_solids_mg_l);
    const ph = asNumber(item.ph);
    const source = asString(item.source) || 'unknown';
    if (id === null || volume === null || temp === null || tds === null || ph === null) {
      continue;
    }
    samples.push({
      id: id,
      label: label,
      volume_ml: volume,
      temperature_c: temp,
      dissolved_solids_mg_l: tds,
      ph: ph,
      source: source,
    });
  }

  const report = buildReport(samples);
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  const outFile = path.join(OUTPUT_DIR, 'report.json');
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2) + '\n', 'utf8');
}

main();
