# V2 M03 · Train exterior · awaiting visual approval

- Work started 2026-12-14 18:38:47 MYT (first workspace check).
- Goal is to refine the existing three-car local train for first-person approach and platform views while retaining its position, colours and collision stops.
- Last approved game tag is ep01-m01 at 962d6f72eebf20cfaeebc56adce1d6b07d0f252d. Its third-person game predates the V2 walk. V2 M02 has no local game tag. The immediate visual and movement comparison uses the clean V2 game sources at 0505561d3142be0d238ee62398fdbc2098f34a29.
- Model is GPT-6 Codex. Account plan label unavailable. This development turn is still open. Final code turn cutoff, completed-turn usage and follow-up test cutoff are pending. Count cached input within input and keep follow-up tests and packaging separate. No acceptance, tag, archive or deployment.

## Local candidate

Last game edit for this preview was 2026-12-14 18:47:23 MYT. This is a file timestamp. The completed code turn and final milestone cutoff can only be identified later.

- `src/train.js` builds the cream and orange cars, roof equipment, front lights, wipers, destination panels, framed glazing, crew and passenger doors, bellows, underframe, bogies and wheels. The fictional local service reads 普通 アストラ. Reflections approximate the horizon and platform lamps and use the existing sunset sky. No live extra camera is used.
- `src/station.js` connects the train to the existing track and passes sky data. `src/coast.js` returns the existing sky function and uniforms without changing the coast rendering.
- [Exact source patch](train.patch) against the V2 commit above. SHA-256 is `47d8df414a5f000441f05bd8d33c9b069cab287ba9aa94c01951da131795ebe8`. The patch was applied to a clean temporary copy of that commit and its src directory matched the local candidate byte for byte.
- First-person captures at 1600 × 900 and eye height 1.54 are [approach](approach.png), [front](front.png), [side](side.png) and [walking beside the train](walk.png).

## Automated checks on 14 December 2026

- Vite built both production games. Both exceed the default 500 kB bundle warning threshold. M02 was 577.38 kB and this build was 611.20 kB before compression. `git diff --check` passed. The controls, collision code, shelter geometry, dependencies and station layout were left in place.
- Replayed the same keyboard inputs at simulated 60 Hz in local Chrome, resetting between paths. The left edge at X −3.2 leads to a front stop at Z 18.48. Walking forward 1.5 seconds then left stops at X −2.925. Adding forward for one second slides to Z 6.378932. Right edge X 3.2 and platform ends Z ±29.6 also matched M02. Checked entry to the shelter at Z 15.95 and return to the main platform.
- The train group remains at (−5.05, 0, 18). Geometry checks found all 12 axle pairs centred on the rails at X −5.81 and −4.29, with tread bottoms at rail height Y −0.871. The platform hides most of the wheel assemblies at eye level.
- At the opening view, draw calls fell from 108 to 97 and triangles rose from 86,810 to 111,776. At the walking view, calls fell from 56 to 50 and triangles rose from 80,422 to 106,438.
- Headless Chrome using SwiftShader, fixed 640 × 360, with a synchronous pixel read per frame. Two runs per build in M02/M03/M03/M02 order. Each run had 26 warm-up frames and 30 timed frames walking forward, turning left after frame 14. The median across 60 frames per build went from 88.25 ms to 114.05 ms. The side section went from 85.15 to 115.35 ms. This measures software rendering with readback. Hardware performance and user acceptance remain unverified.

## User review

First check the cab and track alignment from the opening approach. After that, review the sliding doors and reflections in motion, front and side collision stops, and smoothness beside the windows after resolution settles. Awaiting user feedback.
