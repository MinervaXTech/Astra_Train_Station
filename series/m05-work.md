# M5 · Scenic train journey

Work began on 15 December 2026 at 22:20:56.032 MYT (UTC+08:00).
The session model field is `gpt-6.3-astra`. Account label unavailable.

Build a forward round trip from Astra through a dark tunnel and past a moving seaside panorama. Preserve the seated and walking camera, three connected cars, boarding, exit and station controls. Use the existing sunset, water and procedural assets.

The approved game baseline is V2 tag `ep01-m04`, commit `2adc54e2952a2abd5ad85a2b230ecec9f3c78222`. The V2 working game matches that tag. The separate M1 checkout is the location of the series tools.

## Changes and cutoff

After explicit approval, the M4 game commit above was pushed to `origin/first-person` and verified on GitHub before editing. The two subsequent local record commits stayed local. M5 is saved in `Astra Train Station V2` as `ep01-m05` at `bd468a75d04d205e99d790ce1f999d20f4472b59`. The separate record tag is `ep01-m05-record` at `e74ab0bd6c442c0ce157acd6bdf9ad236ebe5c7f`. No prior milestone records or tags were changed.

The [M5 patch](m05.patch) was applied to V2 on 15 December 2026 at 22:33:41 MYT. Its SHA-256 is `d7e606374f34d262040525159fa8c4314bd77c19388faac220dd51bdf2c1cef0`. Apply only to a clean M4 game with `git apply /path/to/m05.patch`. A fresh copy of the tag plus this patch matched the working source byte for byte.

- `src/main.js` keeps M4's acceleration, braking, seat offsets, first-person controls, doors and gangways. The trip covers 560 game units in 39 simulation seconds after closure.
- `src/station.js` reuses the portal lining for two five-second tunnel passages. Each shift happens with the whole train enclosed. A platform observer stays at Astra while the train is away.
- `src/scenery.js` turns a curved stretch of coast relative to the rigid train. The open section lasts 20 seconds for a stationary rider. Instanced rocks, plants, a bridge, distant islands and a lighthouse pass the windows.
- `src/coast.js` shares the sunset, ocean shader, island profiles and foam generation across the two sections. No new packages or external assets.

## Automated verification

Chrome with software WebGL ran the same platform walk on M4 and M5. The nine sampled positions matched, including the train front at z 18.48, side at x −2.925 and platform ends at z ±29.6. The M4 ride returned after 16 simulation seconds with no open coast.

The M5 checks used an instrumented build with controlled frame times and the existing keyboard and mouse handlers. All 84 seats, nine entrances, both gangways, threshold blocking, door locks, riding while seated, crossing all three cars in motion, platform departure and return, repeat rides, exit and reboarding passed. Also passed 10,000 randomized riding steps. The maximum mean absolute RGB change across either join was 0.161 out of 255 in sampled views from all three cars, and zero from the platform. Visual checks included both sides and the [lighthouse view](m05-window.png).

Vite built the production bundle (640.39 kB, gzip 169.21 kB). It retains the M4 single-bundle size warning. The live Vite game on port 5193 reached the seaside stage and the [offline preview](m05-preview.html) loaded in Chrome. Actual frame rates on player hardware are unconfirmed.

## Player confirmation and release

The player confirmed boarding, sitting, and a smooth full ride. The confirmation turn began at 22:51:07.552 MYT. The two development turns ended at 22:35:36.547 MYT. Their 5,518,442 tokens include 5,400,160 cached input, 99,118 new input and 19,164 output. The 22 automatic reviews used an additional 891,308 tokens. Two follow-up guidance turns ended at 22:50:51.432 MYT and used 216,602 tokens. Packaging and publication were excluded.

The V2 record in `series/ep01-m05` contains the full comparison and ledger. The separate development and follow-up exports are in `milestones/ep01-m05`. The initial partial CSV in this workspace covers only the first turn. Re-export the full ledger from this workspace with `python3 series/usage.py 2026-12-15T22:20:56.032+08:00 2026-12-15T22:50:52+08:00`.

The M4 and M5 exports rebuilt identically. Both offline games, the five-game timeline, M4/M5 comparison, controls, mobile layout and usage were checked in Chrome.

Published the playable M5 build on 16 December 2026 MYT. The [homepage](https://train.sinkalan.com/) opens M5, and [the standalone game](https://train.sinkalan.com/assets/ep01-m05/game.html) uses the approved game bundle. The existing CloudFront read permissions cover these paths. The M5 source archive and usage records are in the local milestone record.

Public byte verification matched the staged homepage, four earlier timeline pages, M5 game, bundle and thumbnail. The M1 to M4 archive manifests and all files they list still matched. Live Chrome checks passed for all five game selections, the M4/M5 comparison, controls and the narrow layout.

The public timeline shows 5,518,442 development tokens and 14m 41s elapsed. The M5 row expands to show cached and new input, output, and the development and follow-up turns in their own tables. The published HTML matched the staged pages at all five timeline URLs. Chrome confirmed mouse and keyboard operation on desktop and mobile. The downloadable CSVs are in the local record.

The [M5 ride recording](m05-scenic-journey.mp4) captures the approved window-seat journey from departure to arrival, with the game's ambient audio. The 46-second recording is 720p at 30 frames per second. The MP4 decoded end to end, and frames were checked at departure, both tunnels, the coast, the lighthouse and arrival.
