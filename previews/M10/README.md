# V2 forward loop and window seats

[Play offline](../../series/ep02-m10/after.html) · [Watch the 54-second demonstration](loop.mp4) · [Compare Version 1 and 2](../../series/ep02-m10/index.html)

The goal was to make T run a full forward circuit and add F for smooth seating while preserving the three-car walk, E doors and sound. Development began 2026-12-15 at 11:15:06 MYT. First workspace check was 11:15:14. The last development turn ended at 12:49:07 MYT. The local player confirmed the ride worked. The separate fix that keeps the distant hillside outside the enclosed tunnel was applied at 12:57:30 MYT and verified by automation.

## Files and scope

- Last approved game was ep01-m01 at 962d6f72eebf20cfaeebc56adce1d6b07d0f252d. The [new game](../../series/ep02-m10/after-source.zip) is ep02-m10 at 2adc54e2952a2abd5ad85a2b230ecec9f3c78222.
- The starting source was V2 at 574157e94b65f0995c775ea88024288c751abad2 plus [M09](../M09/full-v2.patch), SHA-256 `25a4fee540445705e2de441823c6c53a703d172d0dee0cc663bd825e8bd44806`.
- [Loop and seat changes](loop.patch) apply to that M09 source. SHA-256 is `66154faf2509893c72ad36633fc6c38133d2c0df7faedb696caea4e4f1a130ae`. For a clean copy of the V2 starting commit use [the cumulative patch](full-v2.patch), which also includes prior work on doors and the carriage interior. Both patches replayed to the same source.
- The prompts and controls are in index.html and src/main.js. Seat spacing is shared with the model in src/carriage.js. The portals, train shading and horizon visibility are in src/station.js, src/train.js and src/coast.js. No dependencies, external assets or deployments.
- The [usage record](../../series/ep02-m10/usage.csv) covers this iteration only. The recorded model is gpt-6.3-astra. Account label unavailable. Row 1 covers development, row 2 covers the follow-up check. Packaging is excluded and cached input is included in input. [M09 usage](preceding-connected-turn.csv) is separate. Run the usage command from the original workspace with MYT bounds 2026-12-15T11:15:06 and 2026-12-15T12:54:51.

## Playback and checks

The silent demonstration uses controlled Chrome keyboard and mouse events with stepped game time. At 0:00 watch the [rear clear the platform](clear.png) and the [return](return.png). At 0:18 the view switches to boarding, the [seat prompt](sit.png), [window](window.png), [tunnel](tunnel.png), [arrival](arrival.png) and [exit](exit.png).

Automated checks passed for the same platform walk on V1, M09 and the new game, the occupied doorway and path warnings, all nine doors, both gangways, all 84 seat positions, seated look and camera height, repeat rides, door locks, M, the shelter and 10,000 randomized movement steps. At the hidden join the train spans approximately +72 to +120 before crossing to −120 to −72. Platform ends are at ±30 and tunnel entrances at ±40. With the waves held still, both platform viewpoints matched pixel for pixel across the join. Views from each car showed continuous tunnel walls and cabin details. The comparison opened both games and the offline build passed a three-car ride and reload.

## Local replay

1. From the platform press T once. Watch the whole train clear the platform and arrive from the other direction of view, moving forward. Travel takes 16 seconds after the doors close.
2. When parked, open a door with E. Line up with the gap and walk in. Try both gangways.
3. Stand beside a bench, face the window and press F. Press T and turn your view as the station passes. E stays locked during motion.
4. Press F to return to the aisle. At the original stop use E and step onto the platform. Reload to reset.
