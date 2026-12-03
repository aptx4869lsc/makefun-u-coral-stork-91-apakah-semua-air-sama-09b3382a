# Apakah Semua Air Sama?

Deterministic Node.js entry that reads water sample records from `input/samples.json`, classifies each sample by dissolved solids, computes a temperature-adjusted density estimate, and writes a byte-stable report to `/output/report.json`.

Run with:

```bash
node main.ts
```

No network access or third-party dependencies are used. When `/input/samples.json` is unavailable, the entry falls back to an inline copy of the sample data so it still runs.
