# V2 M06 · Platform doors · awaiting player review

Work began 2026-12-14 21:16:51 MYT (first workspace check). Goal is a proximity prompt and E-controlled sliding passenger doors with a warm interior glow, preserving the train position, outside-only collision and V2 walk.

The last approved game tag is ep01-m01 at 962d6f72eebf20cfaeebc56adce1d6b07d0f252d. It predates first-person movement. The immediate baseline is the M05 preview at V2 commit 0505561d3142be0d238ee62398fdbc2098f34a29 with previews/M03/train.patch, previews/M04/coast.patch and previews/M05/sound.patch in order. No acceptance is inferred.

Model is GPT-6 Codex. Account plan label unavailable. The development turn is still open. Completed-turn usage and final code cutoff are pending. Keep follow-up testing and packaging separate. Cached input is part of input. No tags, publication or user approval recorded.

## Review build

Last source edit for this candidate was 2026-12-14 22:49:19 MYT. Work paused during the automatic review limit from about 21:22 until the continuation at 22:44. Elapsed time includes that gap. Active time and completed-turn token counts are unavailable here.

- [Closed](closed.png) · [Sliding](moving.png) · [Open](open.png) · [Along the train](along.png)
- [Exact M05 to M06 patch](doors.patch) with SHA-256 `324edfe4e9a203cdd258efe70840504b886f112f19a388ecfa6fabeb411ffc89`. The patch is already applied in this project. To reproduce, use `git apply previews/M06/doors.patch` from a separate copy at the M05 preview.
- `src/train.js` separates the platform leaves from the car body. `src/doors.js` shares the sliding geometry, creates the illuminated vestibules and checks proximity. `src/station.js` passes the controls to `src/main.js`, which handles E and updates the prompt in `index.html`.
- Each of nine passenger pairs stays in its selected state until toggled or reloaded. The prompt uses player distance and position along the train. Cab and off-platform doors stay fixed. The player stays outside.

## First local test

From a fresh load, keep the view straight and hold W for about 1.3 seconds. Stop at “Press E to open”, turn left, then tap E. Watch both panels slide apart over 1.15 seconds and check the light on the threshold. Tap E to close.

For follow-up checks, reverse halfway and hold E to check repeat suppression. Walk toward the opening and slide along the train. Check that the prompt disappears away from the door and the door stays open. Try another door, toggle M and watch for hitches while moving and opening several doors. Reload to start with closed doors.

## Automated checks

Production build and JavaScript syntax checks passed. Vite still warns about the bundle exceeding 500 kB. Compressed JS went from 159.88 kB to 162.10 kB. The patch applied cleanly to the pre-edit source and reproduced index.html and src byte for byte. No dependency changes.

Headless Chrome replay passed 70 assertions covering the approach, out-of-range input, repeat and Ctrl guards, mute, reversal, independent motion, open-door blocking and sliding past every pair. The train bounds, front stop at z = 18.48, side stop at x = −2.925, platform edges and shelter deck access matched the M05 walk. At the pictured viewpoint the renderer issued 48 draws closed and 51 open. The reclosed screenshot matched the initial one byte for byte.

At 640 × 360 with audio running in headless Chrome, the median synchronized software-rendered frame took 119.5 ms on M05 and 120.7 ms on M06. Each build had two runs of 30 frames, replaying the same walk and E input. The first opening frame took 143.2 and 140.6 ms after preparing materials at startup, down from 239.2 and 254.8 ms in the initial implementation. A small first-use delay may remain. These short tests include GPU readback and cannot predict hardware frame rates. Player review is pending.
