# Apakah Semua Air Sama?

Deterministic Node.js entry that reads water sample records from `/input/samples.json`, classifies each sample by dissolved solids, pH and source, computes a temperature-adjusted density estimate, and writes a byte-stable report to `/output/report.json`.

Run with:

```bash
node /bot/main.ts
```

No network access or third-party dependencies are used.
