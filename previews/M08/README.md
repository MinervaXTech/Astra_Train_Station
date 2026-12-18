# V2 first carriage preview

First workspace check on 2026-12-15 at 10:44:16 MYT. Goal is seamless walking through the existing sliding doors into one stopped carriage with a Japanese local train interior, solid furnishings and safe departure and return controls. Player review is pending.

- Last approved tag is ep01-m01 at 962d6f72eebf20cfaeebc56adce1d6b07d0f252d.
- The immediate V2 base is 574157e94b65f0995c775ea88024288c751abad2 with the existing [round-trip patch](../M07-return/round-trip.patch), SHA-256 5ec497039aaec22b4926a7da26434fc0a8f504bd415ac3f46cf92e020475cb9d. Verified against the working source before editing.
- GPT-6 Codex. Account plan label unavailable. [Preceding return development turn](preceding-return-turn.csv) is measured separately from this revision and earlier [departure and follow-up records](../M07-return/README.md). Current development usage and final code turn cutoff are pending because the turn is open. Cached input is a subset of input. Keep later playtests and packaging separate.

## Review build

The game edits were applied at 2026-12-15 10:52:42 MYT. The [carriage patch](carriage.patch) applies on top of the round-trip preview. SHA-256 is `91c2af5915f47b9d51539aea64c14718ee32966d505af5a099ad53dda81eef80`. The [full V2 patch](full-v2.patch) applies directly to the V2 commit above and includes the earlier train controls. Do not apply both. This working tree already contains the changes.

- `src/carriage.js` builds the first carriage in coach coordinates using generated textures and batched fittings. The side windows look onto the existing scene. Window reflections, warm cabin lighting and the partition window designs are stylized.
- `src/train.js` attaches the interior to the first coach and lines the sliding panels. `src/doors.js` shares the cabin across its three passenger entrances, permits E from inside and keeps the other two coaches exterior-only.
- `src/main.js` handles movement through fully open doors, the step up, seat and end stops, the occupied doorway and the T interlock. The player walks at 3 units per second inside and near the open entrance, with the original 10 on the rest of the platform. `index.html` provides hints.
- The station, shelter, coast, sound, package files and Version 1 are unchanged from the immediate base. No deployment or tags.

[Watch the walkthrough](walkthrough.mp4) · [Enter](entering.png) · [Aisle](aisle.png) · [Seats and windows](seats.png) · [Exit](exiting.png) · [Platform](platform.png)

The silent walkthrough was recorded from the game canvas using scripted keyboard and mouse movements with a controlled frame clock and full resolution. It shows one uncut trip from the original spawn through the nearest door and out of the middle one. It omits the HTML controls. The screenshots include them.

## One test at a time

1. Open [localhost](http://127.0.0.1:5193/) or the standalone [play.html](play.html). Keep the starting view. Hold W for about 1.3 seconds, then press E at the first Car 1 prompt. Wait for “Walk in”. If you see “Line up with door”, tap W or S to adjust. Hold A for about 1.3 seconds to step into the aisle. Stop and look around.
2. Face down the aisle, walk between the seats and try moving into a pole, wall, end partition and closed door. The camera should stop or slide along each one. Check that the windows show the station and sea.
3. Open another door with E from the inside. Pause on the threshold. E should leave the door open and T should leave the train parked. Walk out to the platform. Test closing and reopening from both sides.
4. Step clear on the platform. T should close open doors before departure. Wait for the return prompt, press T again and board after the stop. Toggle M and check normal movement near the shelter. Reload to reset.

## Automated checks

- JavaScript syntax, production build, diff whitespace, both patch replays and byte comparisons passed. Vite retained the existing bundle size warning.
- Chrome repeated the same nine walking checkpoints in ep01-m01, the previous V2 preview and this revision. The V2 walks matched and all three had the same front, side and platform end stops.
- Chrome tested all nine doors, all three entrances on both sides of a round trip, partial and closed doors, occupied thresholds, the T interlock, interior boundaries, M, turning, shelter access and both train path warnings. A separate stress check used 12,000 mixed movement steps with 11,627 on board.
- On localhost and in the standalone production file, browser input tests entered the nearest door, walked to the middle door, checked that T was blocked, exited and started departure. The MP4 decoded successfully. Automated captures do not measure smoothness on the player's computer. Player confirmation remains pending.
