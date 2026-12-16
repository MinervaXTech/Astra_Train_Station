# M08 · Photorealistic Station Materials

Started 2026-12-16 17:34:31 MYT. Model field `gpt-6.3-astra`. Account label unavailable.

Approved baseline in Astra Train Station V2 is `ep01-m07` at `c96428ac412050574d51bcac31e630f391ef72a8`. The game files matched the tag before work. The M11 preview supplies the Astra Bay concept image.

Goal — refine the entrance through the first bench and boarding bay, checking paint and fittings, wood, paving, glazing, planting and afternoon light at walking height. Compare three matched views and preserve the original walk, boarding, seats, gangways and ride. Local development and automated testing only until reviewed.

## Local working build

Game code applied 2026-12-16 17:43:51 MYT to Astra Train Station V2. This is the current game cutoff pending user review. Earlier tags are intact. The local preview and its verification followed the game changes. The working build has no acceptance tag. The code turn completed at 17:44:27.483 MYT. The later continuation from 21:21:24.918 MYT covers preview packaging and verification. It stays separate from development.

The [completed development export](m08-development.csv) contains 3,193,392 tokens from 45 calls. Input of 3,173,951 includes 3,090,606 cached and 83,345 fresh. Output is 19,441. Six review calls used 242,062 tokens separately.

The patch in `previews/ep01-m08/station.patch` has SHA-256 `135ef46f3b5355ed6178c8080ac81d3cb3841e0069941c3b014b135fd2d1b0a8`. The standalone `play.html` has SHA-256 `234326c00dd8324852d9aaafe4ae765c09c6e80e45023ca429b30b2699f84b8a`. The old previews/M08 is the earlier carriage work. The new comparison is `previews/ep01-m08/index.html` in V2.

### Changes and visual checks

The entrance, first bench and adjacent gates were the review section. The painted steel corners, splice hardware, cedar lining, seat slats, slab finish and planters share materials along the station. The gate glazing uses a stationary environment captured once at startup. The first comparison exposed flat shading under the eaves, regular paving, blocky flowers and weak reflections. Subsequent renders refined those areas and added softer sun shadows, darkening at the feet of fixtures, eased bench edges, roof shading and corrosion near steel seams. The original train and distant landscape remain more stylized than the M11 concept.

Paired M07 and M08 screenshots cover the entrance, pillar and train at 37.6 s of the ride, plus the bench and gate glass. Each pair uses equal 1600 × 900 resolution and 1.54 m eye height. The preview README contains exact camera settings. The comparison uses the actual game with the controls hidden and time stepped for the arrival.

### Automated verification

- Vite production build passed. The single JS bundle is 676.68 kB before compression and 183.56 kB gzipped. Vite flagged its 500 kB size advisory.
- The scripted walk matched ep01-m07 at all nine checkpoints. Tested all nine boarding passages, 36 gate movement samples, 84 seat positions, gangways while parked and moving, arrival and reboarding, repeated trips, both route transitions, mouse fallback and 10,000 randomized riding steps.
- On this machine in Chrome with an RTX 3080 Ti, the entrance took 103 draw calls versus 98 for M07. A 1280 × 720 instrumented run with pixel readback measured about 2 ms median per sampled render for each build, both parked and departing. Initialization measured 1.34 s versus 0.63 s for the baseline. These measurements do not establish frame rate on other devices.
- Verified the offline slider at 1280 and 390 px, all five image pairs, the entrance and pillar starts and the moving arrival through parking. All 15 localhost files matched the saved preview. Checked the patch against the baseline and in reverse against the updated game.

No manual confirmation or production deployment for M08 yet.

### Comparison videos · 16 December 2026 MYT

A separate packaging follow-up added five 10-second sliding M07/M08 comparisons, the 50-second chaptered reel and a ZIP under `previews/ep01-m08/videos` in V2. The local comparison page links each camera to its clip. The divider moves across the matched stills at 60 fps. The 1080p export scales the original 1600 × 900 images. Checked MP4 duration, frame counts, chapter markers, decoded comparison frames, ZIP integrity and playback for each video in Chrome over localhost and offline. No changes to game code or development usage.

## Release · 16 December 2026 MYT

The user requested M08 deployment. The V2 game tag ep01-m08 points to 886ce60b78629c28c865185d111c4f396d0ef585. The separate local record tag ep01-m08-record points to 5413054028e1fcadc4f0aa910ca3d6a63395cd78. Rebuilt the two versions, verified all checksums, and opened both local comparison games. The live M08 JavaScript matched the recorded build. Published to train.sinkalan.com with eight timeline entries, a matched M07/M08 comparison and the completed development total. Automated verification matched all nine public files and the root URL, tested seven widths, the comparison slider, M07 reload, earlier games, M06–M08 usage totals and a standalone M08 departure. No separate manual gameplay result was supplied. Deployment is outside the development cutoff.
