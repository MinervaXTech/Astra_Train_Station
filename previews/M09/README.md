# V2 connected carriages and passenger ride

The first workspace check was 2026-12-15 at 10:58:14 MYT. The goal is to connect all three existing coaches with level enclosed gangways, allow a safe ride with T, and restore access to the platform at the stop. Keep the existing platform controls, shelter, sea and sound.

- Last approved game tag is ep01-m01 at 962d6f72eebf20cfaeebc56adce1d6b07d0f252d.
- Working base is V2 at 574157e94b65f0995c775ea88024288c751abad2 with the [first carriage patch](../M08/full-v2.patch) applied. Verified the source against the previous preview before editing.
- GPT-6 Codex. Account plan label unavailable. [Previous carriage development turn](preceding-carriage-turn.csv) was exported separately. Current turn usage and final code turn cutoff are pending until the turn closes and the player reviews the game. Keep follow-up tests and packaging separate. Cached input is included in input.
- Local preview only. No acceptance, tags or deployment.

## Code under review

This candidate was applied on 2026-12-15 at 11:05:01 MYT. The working game contains the [incremental patch](connected.patch) on top of the M08 preview. SHA-256 is `a4cabbd4996e9350243604f0bf13228846dd5b9f7e2a18cbc20b78b53fbff2d3`. For a clean copy of the V2 commit above, use [the full patch](full-v2.patch) instead. The full patch includes the earlier station wiring for train departure.

- `src/train.js` opens the connected shell ends and builds hollow coupling surrounds. `src/carriage.js` shares the room geometry across three coaches, numbers the cars and spans both joins with level, enclosed gangways. Each bridge has a ribbed floor, handrails, lights and destination car signs.
- `src/doors.js` replaces the old shallow vestibules with access to all three interiors. All nine platform entrances work from either side at the stop.
- `src/main.js` keeps passenger movement and obstacles relative to the train, then places the camera in the world each frame. `index.html` adds ride status. The seat and handrail boundaries have the same clearance. The outer ends and trackside doors stay closed.
- When the player is aboard, T closes the doors and runs a 12-second round trip on the existing rails. The train travels 20 units toward the starting end, brakes, then returns automatically to the platform. Doors stay locked until the original stop. On foot, T still sends the train away and a separate T recalls it. This avoids carrying passengers into the fade at the end of the short track.
- No changes to Version 1, station layout, sea, shelter, sound, dependencies, hosting or prior previews.

## One test at a time

1. Open [the V2 game](http://127.0.0.1:5193/) or [play.html](play.html) in a desktop browser with WebGL 2. Keep the mouse still and hold W for about 1.3 seconds to the first Car 1 prompt. Press E, wait for “Walk in” and hold A for about 1.3 seconds to reach the middle of the aisle. Use short W or S taps to align with the opening if needed.
2. Still facing straight down the platform, hold W through the two numbered gangways to Car 3. Try walking back with S. Check the handrails and aisle edges, ceiling, floor and outside end stops.
3. Stand fully inside near a window and tap T. Check that open doors finish closing, then watch the platform pass while standing still. Turn, walk between cars and try E during the trip. Doors should remain locked. M should still toggle sound.
4. When “Doors locked” disappears and the train is back at the platform, walk to a platform door, press E and walk out. T and E should refuse to close the door while you straddle the threshold. From a clear place outside, test T to depart and T to recall. Reload to reset.

## Automated verification

Syntax, diff whitespace, production build and both patch replays passed. The Vite bundle size warning remains. Chrome repeated the same nine checkpoints on the approved tag, the previous V2 build and this candidate. The two V2 walks matched. All three had the same parked front, side and platform stops.

Chrome exercised all nine entrances, occupied sills, closure of several doors, the two gangways in both directions, the outer end stops, riding from a gangway, walking during motion, door locks, camera rotation, sound control, shelter entry, exterior dispatch and recall, path warnings and reboarding. Three rides supplied 360 stationary camera samples without measurable drift in train coordinates. A separate stress test passed 10,000 mixed movement steps during rides. Local performance and player confirmation remain open.

Chrome also tested the final localhost and standalone builds with browser key events and a controlled frame clock. Both passed entry in Car 1, starting the ride in Car 2, walking to Car 3 while moving, attempted E during the trip and exit after arrival.

## Preview footage

[Continuous ride video](ride.mp4) · [Boarding](boarding.png) · [First connection](car-1-to-2.png) · [Inside the gangway](gangway.png) · [Second connection](car-2-to-3.png) · [Outbound](outbound.png) · [Riding](riding.png) · [Returning](returning.png) · [Exit](exiting.png) · [Platform](platform.png)

The silent 40-second capture uses scripted keyboard and mouse input, controlled animation timing and a fixed 960 × 540 resolution. The recording started before the final frame-rounding correction to door unlock timing. The change was checked separately in the final builds. The video boards Car 1, walks through both connections, starts T in Car 3, holds the viewpoint still while the platform passes, then exits after the stop. All 807 frames decoded successfully. Real-time frame rates depend on the device.
