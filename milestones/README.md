# Astra milestone replay

The [station timeline](https://train.sinkalan.com/) opens on Milestone 5. Each milestone has a direct timeline URL from `/m01.html` through `/m05.html`. **Compare** pairs M1 with M2, M3 with M2, M4 with M3, and M5 with M4. **Play** loads the selected game. M4 adds a forward train loop, three connected cars and window seats. M5 extends the ride with tunnels, island views and a lighthouse. Use E for doors, F to sit or stand and T to ride.

The timeline reports development usage for each milestone. The [M5 record](../series/ep01-m05/milestone.json) identifies the approved game, and the M5 usage row links to separate follow-up counts. The pinned M1, M2, M3 and M4 archives are checked before building the timeline.

## Rebuild Milestone 5 locally

Run from the Version 2 repository with its existing dependencies installed. Fetch the live M1, M2, M3 and M4 archives if the files are unavailable locally.

```bash
release=.sites-runtime/train-release
mkdir -p "$release/original" "$release/site/ep01-m02" "$release/site/ep01-m03" "$release/site/ep01-m04"
for milestone in ep01-m01 ep01-m02 ep01-m03 ep01-m04; do
  target="$release/site/$milestone"
  if [ "$milestone" = ep01-m01 ]; then target="$release/original"; fi
  curl --fail --silent --show-error "https://train.sinkalan.com/$milestone/SHA256SUMS" -o "$target/SHA256SUMS"
  while read -r hash key; do
    mkdir -p "$(dirname "$target/$key")"
    curl --fail --silent --show-error "https://train.sinkalan.com/$milestone/$key" -o "$target/$key"
  done < "$target/SHA256SUMS"
  (cd "$target" && sha256sum --check SHA256SUMS) || exit 1
done
npm run build
node milestones/build.mjs
```

The builder writes the release to `.sites-runtime/train-release/site/` and checks the new game bundle against the build from the approved tag. For a local preview, copy the root M1 files alongside the generated timeline first.

```bash
mkdir -p "$release/preview"
cp -R "$release/original/." "$release/preview/"
cp -R "$release/site/." "$release/preview/"
python3 -m http.server 5197 --bind 127.0.0.1 --directory "$release/preview"
```

The public M5 game is at `/ep01-m05/game.html`. The game bundle, source ZIP, usage files, record and checksums are in the same folder. Upload new supporting files before the timeline pages. Keep the earlier milestone archives and existing hashed assets available.
