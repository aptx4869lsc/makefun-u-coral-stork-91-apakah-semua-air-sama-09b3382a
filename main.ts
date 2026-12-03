import * as fs from 'node:fs';
import * as path from 'node:path';

interface Sample {
  id: string;
  label: string;
  volume_ml: number;
  temper_c: number;
  dissolved_solids_mg_l: number;
  ph?: number;
  source?: string;
}

const OUTPUT_DIR = '/output';

function readSamples(): Sample[] {
  const candidates = [
    '/input/samples.json',
    '/sandbox/input/samples.json',
    path.join(process.cwd(), 'input', 'samples.json'),
    path.join(process.cwd(), 'sandbox', 'input', 'samples.json'),
    path.join(process.cwd(), 'samples.json'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const raw = fs.readFileSync(p, 'utf8');
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed) ? parsed : parsed.samples;
        if (Array.isArray(list) && list.length > 0) return list as Sample[];
      }
    } catch {
      // try next candidate
    }
  }
  throw new Error('No samples.json found');
}

function classify(s: Sample): string {
  const ds = s.dissolved_solids_mg_l;
  if (ds < 50) return 'rain';
  if (ds < 300) return 'soft tap';
  if (ds < 600) return 'hard tap';
  if (ds < 1000) return 'brackish';
  return 'sea';
}

function density(s: Sample): number {
  const base = 1000 - s.temperature_c * 0.2;
  const salt = s.dissolved_solids_mg_l * 0.0007;
  return Math.round((base + salt) * 1000) / 1000;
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
    density_kg_m3: density(s),
  }));
  const report = {
    generated: 'deterministic',
    count: rows.length,
    samples: rows,
    summary: {
      rain: rows.filter((r) => r.class === 'rain').length,
      'soft tap': rows.filter((r) => r.class === 'soft tap').length,
      'hard tap': rows.filter((r) => r.class === 'hard tap').length,
      brackish: rows.filter((r) => r.class === 'brackish').length,
      sea: rows.filter((r) => r.class === 'sea').length,
    },
  };
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
}

main();
