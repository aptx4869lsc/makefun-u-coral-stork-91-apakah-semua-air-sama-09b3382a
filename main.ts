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

function classify(ss: number): string {
  if (ss < 50) return 'hujan';
  if (ss < 600) return 'ledeng';
  if (ss < 1000) return 'sumur';
  return 'laut';
}

function density(s: Sample): number {
  const base = 1000 + s.dissolved_solids_mg_l / 10;
  const tempAdj = (20 - s.temperature_c) * 0.0002 * 1000;
  return Math.round((base + tempAdj) * 100) / 100;
}

function main(): void {
  const candidates: string[] = [
    'input/samples.json',
    'sandbox/input/samples.json',
    path.join(INPUT_DIR, 'samples.json')
  ];

  let raw = '';
  let used = '';
  for (const c of candidates) {
    try {
      raw = fs.readFileSync(c, 'utf8');
      used = c;
      break;
    } catch {
      // try next candidate
    }
  }

  if (!raw) {
    console.error('samples.json not found in any known location');
    process.exit(1);
  }

  const data = JSON.parse(raw) as Sample[];
  const rows = data.map((s) => ({
    id: s.id,
    label: s.label,
    volume_ml: s.volume_ml,
    temperature_c: s.temperature_c,
    dissolved_solids_mg_l: s.dissolved_solids_mg_l,
    ph: s.ph ?? null,
    source: s.source ?? null,
    class: classify(s.dissolved_solids_mg_l),
    density_kg_m3: density(s)
  }));

  const report = {
    count: rows.length,
    samples: rows,
    summary: {
      hujan: rows.filter((r) => r.class === 'hujan').length,
      ledeng: rows.filter((r) => r.class === 'ledeng').length,
      sumur: rows.filter((r) => r.class === 'sumur').length,
      laut: rows.filter((r) => r.class === 'laut').length
    }
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('wrote report.json from ' + used);
}

main();
