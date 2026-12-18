# V2 departure and return preview

The initial development turn began 2026-12-15 10:14:56 MYT. The first workspace check for this revision was 10:30:43 MYT. The revised goal is to let the player call the same train back with T after departure, slow it to its original stop, restore E and allow further round trips. Keep the existing rails, safety clearance and first-person controls. Player review is pending.

The approved comparison tag is ep01-m01 at 962d6f72eebf20cfaeebc56adce1d6b07d0f252d. The V2 base is 574157e94b65f0995c775ea88024288c751abad2 with the [earlier departure preview](../M07/README.md) applied. No tags or deployments.

[Completed development so far](development-so-far.csv) covers the first departure turn. [Follow-up](follow-up.csv) covers localhost and the return discussion. These are local exports from the Version 1 workspace where this conversation started. The recorded model field was gpt-6.3-astra. Account plan label unavailable. Cached input is included in input. Review calls are separate. The current development turn is still open, so its usage and the final code turn cutoff are pending. Keep later playtests and packaging separate.

## Changes for review

Applied this revision at 2026-12-15 10:32:41 MYT. The [incremental patch](return.patch) changes `src/main.js` and `index.html` from the departure preview. The [full patch](round-trip.patch) applies directly to the V2 base and includes the earlier changes to `src/doors.js`, `src/station.js` and `src/train.js`. Both describe the code already in the working tree. Use just the patch matching your starting point.

The train retraces its route on the same rails, slowing over the last four seconds. The player must be clear before either trip. The collision boundary protects the approach and releases the platform edge behind the train. E becomes available again at the original stop. Extra T presses during travel are ignored.

## One test at a time

1. Open [the updated local game](http://127.0.0.1:5193/) or [play.html](play.html) in a desktop browser. Stay at the starting position, tap T and wait for “T to return”. Tap T once more. Watch the train slow to a stop and the hint switch back to “T to depart”.
2. After it stops, walk straight with W for about 1.3 seconds to the first E prompt. Open a door and press T. The door should close before departure.
3. When the train is gone, hold A to the edge and press T. A warning should appear. Move right with D and tap T again. Try walking left as the train arrives. You should stop safely beside it.
4. During another trip, walk, turn and toggle M. Reload to reset the train and player.

## Automated checks

The build, syntax check and patch replay passed. Vite retained its bundle size warning. Headless Chrome repeated the same walk on ep01-m01, the V2 base and this revision. The V2 positions matched at all nine checkpoints. Controlled-frame checks passed for door closure, departure and return clearance, moving along the safety boundary, braking, restored E prompts, sound controls and 25 consecutive round trips without position drift. These tests do not establish player approval or real-time smoothness.

Chrome also opened the updated localhost build and ran the offline preview through departure and return. See [braking](returning.png) and [parked again](parked.png).
