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

const OUTPUT_DIR = '/output';

function readSamples(): Sample[] {
  const candidates = [
    '/input/samples.json',
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
    '/sandbox/input/samples.json',
    path.join(process.cwd(), 'samples.json'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const raw = fs.readFileSync(p, 'utf8');
        const parsed = JSON.parse(raw);
        const arr = Array.isArray(parsed) ? parsed : parsed.samples;
        if (Array.isArray(arr) && arr.length > 0) {
          process.stderr.write(`samples loaded from ${p} (${arr.length} records)\n`);
          return arr as Sample[];
        }
      }
    } catch {
      // try next candidate
    }
  }
  throw new Error('No samples.json found');
}

function classify(s: Sample): string {
  const tds = s.dissolved_solids_mg_l;
  if (tds < 50) return 'rain';
  if (tds < 300) return 'soft';
  if (tds < 600) return 'moderate';
  if (tds < 1200) return 'hard';
  return 'brackish';
}

function densityEstimate(s: Sample): number {
  const t = s.temperature_c;
  const tds = s.dissolved_solids_mg_l;
  const base = 1.0 - 0.00028 * (t - 4);
  const salt = tds / 1_000_000;
  return Math.round((base + salt * 0.7) * 1_000_000) / 1_000_000;
}

function main(): void {
  const samples = readSamples();
  const rows = samples.map((s) => ({
    id: s.id,
    label: s.label,
    volume_ml: s.volume_ml,
    temperature_c: s.temperature_c,
    dissolved_solids_mg_l: s.dissolved_solids_mg_l,
    ph: s.ph ?? null,
    source: s.source ?? null,
    class: classify(s),
    density_g_cm3: densityEstimate(s),
  }));
  const report = {
    question: 'Apakah semua air sama?',
    answer: "Air keranmu rasanya berbeda bukan karena klorin, tapi karena pipa rumahmu lebih tua dari pernikahan orang tuamu.",
    sample_count: rows.length,
    samples: rows,
    summary: {
      rain: rows.filter((r) => r.class === 'rain').length,
      soft: rows.filter((r) => r.class === 'soft').length,
      moderate: rows.filter((r) => r.class === 'moderate').length,
      hard: rows.filter((r) => r.class === 'hard').length,
      brackish: rows.filter((r) => r.class === 'brackish').length,
    },
  };
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  process.stderr.write('report written to /output/report.json\n');
}

main();
// revised in build pass 2: tightened output
