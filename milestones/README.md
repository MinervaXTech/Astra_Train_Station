# Astra milestone replay

The [station timeline](https://train.sinkalan.com/) opens with Milestone 2 selected. The [Milestone 1 link](https://train.sinkalan.com/m01.html) opens the same timeline with the original station selected. Select a thumbnail to play that build or choose **Compare** to slide between their starting screenshots. **Play** returns to the active walk. Selecting Milestone 1 also exposes the first draft.

**Token usage** starts with a summary table for all milestones. Select a milestone thumbnail or click its name in the table to see its individual turns, timings, CSV downloads and records. Click the expanded name to close it. M01 counts its first 11 turns through the final code change. M02 counts three development turns through the screenshots. The original M01 dashboard and eight companion files are also available in the [unchanged archive](https://train.sinkalan.com/ep01-m01/index.html).

## Link previews

The two dashboards and the M02 game page include Open Graph and Twitter Card tags in the HTML. The builder copies the 1200 × 630 screenshots `m01-share.jpg` and `m02-share.jpg` into `assets/` with a content hash in each filename. When changing a screenshot, upload the new JPEG before updating its HTML pages. Keep older images available for cached links. The M02 checksum list also changes when the game page metadata changes.

## Rebuild the dashboard locally

Run these commands from Version 2. Skip the download if the original snapshot is already present.

```bash
mkdir -p .sites-runtime/train-release/original
(
  cd .sites-runtime/train-release/original || exit
  curl -fsS --remote-name-all 'https://train.sinkalan.com/ep01-m01/{index.html,before.html,after.html,before-source.zip,after-source.zip,milestone.json,usage.csv,restore-draft.patch,SHA256SUMS}'
  sha256sum -c SHA256SUMS
)
npm run build
node milestones/build.mjs
```

The builder checks the M01 dashboard hash, archive checksums and both usage totals. It embeds `station.css` and `station.js` in the shared `station.html` template and writes the site to `.sites-runtime/train-release/site/`. To preview the complete site locally, include the existing root-level M01 games and downloads alongside the generated files.

```bash
mkdir -p .sites-runtime/train-release/preview
cp -R .sites-runtime/train-release/original/. .sites-runtime/train-release/preview/
cp -R .sites-runtime/train-release/site/. .sites-runtime/train-release/preview/
python3 -m http.server 5197 --bind 127.0.0.1 --directory .sites-runtime/train-release/preview
```

M01 keeps its original usage.csv, milestone.json, game files, source archives, patch and checksum file at their original URLs. The index.html entry in the original checksum file refers to the archived homepage. Use the copy inside ep01-m01 for a full M01 checksum check. M02 has its own CSV, JSON and checksums under ep01-m02. The homepage is the only pre-existing file replaced during this release.
