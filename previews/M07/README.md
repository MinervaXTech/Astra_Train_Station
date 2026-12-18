# V2 train departure preview

Started 2026-12-15 10:15:01 MYT at the first workspace check. The goal is a one-time T departure on the existing rails with automatic door closure, a clear path and uninterrupted first-person controls. Reload resets the train.

- Last approved game tag is ep01-m01 at 962d6f72eebf20cfaeebc56adce1d6b07d0f252d.
- The current V2 source is unchanged since 1d8444debc95f1ab699f6caba44d64dfe6c5bf78. The working base is first-person at 574157e94b65f0995c775ea88024288c751abad2.
- Model is GPT-6 Codex. Account plan label unavailable. This development turn is open. Usage and the final code turn cutoff are pending. Keep follow-up tests and packaging separate from completed development turns. Cached input is a subset of input.
- Awaiting player review. No acceptance, tags or deployment.

## Candidate for review

Applied the last game edit on 2026-12-15 at 10:20:47 MYT. The [source patch](departure.patch) applies to the V2 base above and is already applied in the working folder. Its SHA-256 is `aa8ee943c444d5582315582fc459a7c8ee2c0986fc8b6ad85e22a6e26c4a25c8`. The edit time marks this candidate. The last completed code turn must be identified after review.

[Before](before.png) · [Accelerating](during.png) · [Passing](passing.png) · [After](after.png) · [Blocked](blocked.png)

- In `src/station.js`, the existing 108-unit rail bed gives an endpoint of Z = 54. The train starts at X = −5.05, Z = 18 with its cab facing positive Z. All three coaches, the cab and the door panels belong to one train group.
- In `src/main.js`, T requests departure once. The game checks the player's clearance twice, first on T and again when the doors finish closing. If blocked it stays parked and asks the player to step clear and retry. The reserved strip shrinks behind the moving train. The train accelerates for four seconds and cruises at 16 units per second. Shadow updates stop when the train is gone.
- `src/doors.js` closes all nine pairs with their existing animation. `src/train.js` keeps the interior lights and handles moving with the windows and fades the train over the last 14 units of track. `index.html` provides the brief warning and keyboard guidance.

## One test at a time

1. Open [play.html](play.html) in a desktop browser with WebGL 2. It contains the production bundle and Three.js license and runs offline. Keep the starting view and tap T once. The cab should ease toward you on your left. The last coach should clear the platform within about seven seconds. A second T should do nothing.
2. Reload. The train should return with closed doors. Keep the mouse still and walk forward with W for about 1.3 seconds to the first E prompt. Turn left, open with E and tap T. Watch the doors and light finish closing before the train moves. E should stay inactive during and after departure.
3. Reload. Hold A to the left edge, release, then press T. The train should wait and show a brief instruction. Move right with D and press T again. Hold A while it passes. The player should stop safely beside the train and reach the platform edge after the rear clears.
4. Reload and start another departure. Walk, turn and toggle M as the train passes. Check the shelter and sea from the platform. Reload again to reset.

## Automated verification

The production build and JavaScript syntax checks passed. Vite reported its existing bundle size warning. Reapplying the patch to a clean V2 snapshot reproduced the working game files byte for byte. Version 1, dependency files, prior previews and tags are unchanged.

Headless Chrome replayed the same walk on ep01-m01, the V2 base and this candidate. All three stopped at the cab at Z = 18.48, the side at X = −2.925 and platform ends at Z = ±29.6. The V2 walks matched at all nine checkpoints. Additional controlled-frame checks covered key repeats and modifiers, the warning timeout, moving into the path while doors close, retry, all nine pairs, reversal, partial opening, light spill, movement, turning, mute, shelter entry, one-time departure, released collision space and reload. Production captures used Chrome with controlled frame timing. The existing adaptive resolution reduces detail in the last frame.

On the local development server, Chrome accepted W and M during departure and showed clear rails at the end. The headless run observed 112 animation frames in 10.77 seconds including screen captures. Smoothness on the player’s machine still needs confirmation.
