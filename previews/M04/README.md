# V2 M04 · Seaside view · awaiting review

Work began 2026-12-14 20:19:53 MYT (first workspace check). The goal is to deepen the existing sea view with distant islands and gentle sunset waves while preserving the walk, station, train and inland hills.

The last approved game tag is ep01-m01 at 962d6f72eebf20cfaeebc56adce1d6b07d0f252d. It predates first-person movement. The same-walk comparison uses the untagged M03 candidate, V2 commit 0505561d3142be0d238ee62398fdbc2098f34a29 plus the local M03 train.patch (SHA-256 47d8df414a5f000441f05bd8d33c9b069cab287ba9aa94c01951da131795ebe8). M03 remains unconfirmed.

Model is GPT-6 Codex. Plan label unavailable. Usage for this open development turn and the final code turn cutoff are pending. Keep completed development usage separate from follow-up tests and packaging, counting cached input within input. No tag, release, deployment or acceptance.

## Candidate and local review

The last source edit was 2026-12-14 20:24:45 MYT. This is the file timestamp for this preview. The final turn cutoff is still open.

Only `src/coast.js` changed since the M03 candidate. The open water is beyond the right-hand railing at positive X. The inland hills and tracks remain at negative X. This pass keeps the existing shore, rocks and waterline. It adds layered island profiles with haze, slow wave displacement, crossing ripples, reflected colour under the islands, a broken golden path towards the sun and foam around the existing shoals. Island reflections approximate the two distances with a single horizon profile.

[Look out to sea](ocean.png), [look toward the sunset](gold.png) and [turn back to the train](return.png). These first-person captures are 1600 × 900 at (2.56, 1.54, 0.30) with the original 64° vertical field of view. The [eight-second clip](sea-to-train.mp4) uses the same position with a scripted turn and fixed time steps at 24 frames per second, rendered locally from V2. It illustrates the motion. Use the live build to judge device performance.

[Exact source patch from M03](coast.patch). SHA-256 of the patch is `b64198623021deba08dbddd412392d8810e02d8b9d395965687c15d39fbbdbce`. The resulting coast.js is `979f0317ea2a704223e67e5f38b3d404bc0885ef26fccd6ec4be236a839c3a97`.

## Automated checks

- Applied the patch to a temporary copy of the M03 source. The full src directory matched byte for byte. The Vite production build and whitespace check passed. Both builds showed the size warning. JavaScript grew from 611.20 to 614.65 kB before compression.
- Replayed the same keyboard paths at simulated 60 Hz. Both builds stopped at the sea edge X 3.2, platform ends Z ±29.6, front train corner Z 18.48 and train side X −2.925. Forward-left movement slid along the train. At Z 15.95 the shelter deck remained accessible to X 7.4 and the player walked back to the platform.
- Inspected the coast at eye level from the main platform, shelter and far end. Frames two seconds apart at the same pose show changing water and a stable skyline. The rendered MP4 has 192 frames at 960 × 540 and passed a full decode check.
- Headless Chrome, SwiftShader, 640 × 360, synchronous readback per frame, two runs of each production build in M03/M04/M04/M03 order. Each run walked forward for 2.815 simulated seconds and right for 0.378 seconds, turned to sea, warmed up, then sampled 12 frames stationary and 18 turning back and settling. Median time across the 24 sea samples rose from 34.9 to 37.3 ms. Across all 60 samples per build it rose from 44.5 to 49.7 ms. Hardware performance remains unverified.

## Awaiting user confirmation

First check the water, island spacing and sunset light from the right-hand rail. Then assess walking and turning smoothness, edge stops, shelter access and train collisions. No manual results recorded yet.
