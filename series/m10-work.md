# M10 · Cinematic Lighting and Realistic Train Journey

Development started 2026-12-19 02:55:41.425 MYT from local turn metadata. First clock reading 02:55:55 MYT. Model field `gpt-6.3-astra`. Account label unavailable. Goal — believable passenger lighting, glass, tunnel transitions, sunset water and motion with all M09 controls and the forward loop intact.

Local preview forked from V2 ep01-m09-release, f12f94e08e79a798b1c29a78c3806007698b418c. This is the deployed M09 baseline. The recorded ep01-m09 at 59c5c96c1c1493530f6b10f06dd736efc8711bc7 differs in the game by one prompt line. The user approved deployment on 19 December. See release notes below.

## Local delivery

[Play offline](m10-preview/play.html#bay) · [Start seated](m10-preview/play.html#window) · [Lower quality](m10-preview/play.html?quality=low#bay) · [Compare eight views](m10-preview/index.html) · [Source patch](m10-preview/m10.patch) · [Full game](m10-preview/game/)

The offline game is self-contained. The comparison needs the JPEGs beside it. The game source cutoff for this preview was 2026-12-19 03:02:13.797 MYT, the last edit to src/sunlight.js. Packaging and validation continued after that edit. The root game, V2, earlier records and tags are unchanged. These files were the input to the subsequent release.

To replay the patch in an extracted V2 ep01-m09-release tree, use `git apply /path/to/m10.patch`. For the complete source folder, run `npm ci` then `npm run dev` from `m10-preview/game` if installed packages are absent. Package files and all asset inputs match M09. No new dependencies. The smaller rendering preset is selected with `?quality=low` before any URL fragment. It uses a smaller shadow map and initial render scale, disables MSAA and skips the half-float post-processing passes. Both settings retain automatic resolution tuning.

## Game changes relative to M09 release

| Files under m10-preview/game | Changes |
|---|---|
| src/coast.js, src/scenery.js | Directional light, sky, window light and water use the same sun vector for each frame. The station afternoon and coastal sunset retain the two M09 sun positions. They change inside the tunnel. On the curve the sun stays fixed relative to the islands. A one-time projection of sunward trunks and leaf sprays uses their seeded positions and alpha mask. Oblique swells bend shorter ripples. View and sun half-vectors resolve glints on tilted facets. |
| src/sunlight.js, src/station.js | Project through the sashes and moving doors. Test roof, column, post, foliage and portal coverage in scene coordinates. Apply direct illumination, diffuse floor bounce, contact shading, grip wear and cloth nap. The two wall lights per lining module give local amber falloff over a steady interior light level. Widen the daylight fade and reduce portal glow. Disable stale station shadows on the bridge. |
| src/glass.js, src/train.js, src/carriage.js | Replace painted passenger window streaks with capped Schlick Fresnel blending. Trace a simplified opposite wall, seats, poles, loops and ceiling in carriage space. Vary blur with the existing noise field. The exterior station cube capture still runs once. No per-frame reflection renders. |
| src/surfaces.js | Vary paving roughness across wear, grain, joints and weathered pockets. |
| src/main.js, index.html | Add load transfer from the velocity derivative and small speed-dependent vibration. Apply only while drawing, with the original position and pitch restored afterward. V cycles full, low and off. Reduced-motion preference starts at off. Add the lower quality option and skip deep-tunnel station shadow refreshes for passengers. |

## Visual evidence

The [comparison](m10-preview/index.html) uses Chrome 159.0.8154.58 on Linux with ANGLE Vulkan SwiftShader. Screenshots are 1152 × 648 from the game canvas, without HUD, motion offsets or adaptive resizing. The simulation and wave clock use the indicated trip time. At zero the doors are fully open. Other views have closed doors. Camera height and orientation match between builds. Coordinates aboard are relative to the train origin. The standing platform view uses world coordinates.

| View | Seconds | Position X, Y, Z | Yaw, pitch in radians | M09 | M10 |
|---|---:|---|---|---|---|
| Platform | 0 | -1.22, 1.54, 28.45 | -.145, -.026 | [Before](m10-preview/m09-platform.jpg) | [After](m10-preview/m10-platform.jpg) |
| Seated | 0 | 1.02, 1.374, -5.86 | 1.08, -.21 | [Before](m10-preview/m09-window.jpg) | [After](m10-preview/m10-window.jpg) |
| Tunnel | 6 | same seat | -.83, -.14 | [Before](m10-preview/m09-tunnel.jpg) | [After](m10-preview/m10-tunnel.jpg) |
| Passing lamp | 6.25 | same seat | -.83, -.14 | [Before](m10-preview/m09-lamp.jpg) | [After](m10-preview/m10-lamp.jpg) |
| Sunset | 18 | same seat | -1.37, -.048 | [Before](m10-preview/m09-coast.jpg) | [After](m10-preview/m10-coast.jpg) |
| Tree cover | 19.28 | same seat | 1.12, -.16 | [Before](m10-preview/m09-trees.jpg) | [After](m10-preview/m10-trees.jpg) |
| Aisle | 21 | 0, 1.684, -2.71 | .085, -.24 | [Before](m10-preview/m09-sun.jpg) | [After](m10-preview/m10-sun.jpg) |
| Return | 34.95 | same seat | -1.16, -.12 | [Before](m10-preview/m09-return.jpg) | [After](m10-preview/m10-return.jpg) |

I inspected the paired frames. In M10 the reflected handles and lights are easiest to see in the tunnel. The lamp warms the lining below the pane. At sunset the lower orange veil on the pane is gone and the reflection path breaks around the rocks. The new low-angle light falls high on the opposite seat backs. Floor illumination is mostly soft bounce with direct light at open doorways. The platform change is subtle. The station sign and lighthouse remain visible on return.

Additional M10 frame sheets use 480 × 270 per sample, read left to right and down.

- [Departure, tunnel and sunset exit](m10-preview/sequence-0.jpg) at 3.3, 3.65, 4, 4.35, 5.2, 6, 6.25, 6.5, 7.36, 7.38, 8.1, 8.45, 8.8, 9.2, 9.55 and 9.9 s.
- [Trees, second join and return](m10-preview/sequence-16.jpg) from 18.72 to 19.28 s in .08 s steps, then 32.36, 32.38, 33.8, 34.2, 34.55, 34.9, 35.3 and 35.7 s.

Tree shadows moved across the opposite bench and floor. I saw no abrupt exposure reset at either hidden join or obvious alternating shadow error in these samples. The tunnel wall opening still passes the window quickly. Finite samples cannot rule out flicker at normal playback speed. Reflection details are approximate, particularly at grazing angles and near the end of each car. The simplified reflection omits moving scenery, signage and some fittings. Tree coverage approximates leaf depth. The fixed platform probe, analytical cabin light and water highlights have no ray-traced secondary bounces.

## Automated checks and timing

Chrome WebGL software rendering at 640 × 360 with the default effects. Matched builds used two warmup frames and eleven measured animation intervals per view. One pixel was read back per frame to synchronize rendering. FPS is 11 divided by elapsed seconds. The train and waves advanced by 1/60 s per moving frame. The timing harness disabled adaptive resolution. Each row is one short sample, excluding startup.

| View | M09 FPS | M10 FPS |
|---|---:|---:|
| Platform | 1.37 | 1.41 |
| Parked window seat | 2.10 | 1.96 |
| Tunnel | 1.35 | 1.89 |
| Coast at sunset | 7.39 | 7.50 |
| Return at 36.7 s facing the opposite seats | 1.34 | 1.35 |
| Moving aisle | 3.48 | 3.17 |

The parked seat and aisle were slower in this run. The largest gain was in the tunnel where the platform shadow refresh can be skipped. SwiftShader was well below the project's 40 FPS resolution threshold in both builds. A later desktop GPU run is recorded below. Mobile GPU performance, audio quality and subjective comfort remain unverified. These numbers are not comparable to the earlier M09 RTX measurements.

- Both builds matched the four WASD walk checkpoints. Scripted mouse drag, boarding and exiting at all nine openings, the occupied-door interlock, E, blocked T, F, E then T, moving gangways in both directions, three trips with automatic reopening and exit after return passed. The scripted logic tests skipped rendering and checked restored camera positions. Mute and unmute labels changed with M. M10 also cycled V through the three motion settings.
- The packaged game opened on the platform. The reduced preset opened at the seat with the emulated reduced-motion preference and showed Motion off. E then T reached departure. All eight comparison pairs decoded, and the slider worked at 1280 and 390 CSS pixels.
- A clean release-tag patch replay matched the source and production build byte for byte. Reverse patch check passed. Vite 8.4.2 reported the existing large chunk advisory at 728.65 kB (202.57 kB gzip).

The user requested deployment after the local preview. No separate manual results for individual scenes were reported.

## Usage boundary

The [completed development turn](m10-development.csv) ran from 02:55:41.425 to 03:07:48.854 MYT, taking 12m 07s. It used 5,206,363 tokens over 64 model calls. Input of 5,183,646 includes 5,079,943 cached and 103,703 new. Output was 22,717. Eleven automated reviews used 385,188 separately. The [localhost follow-up](m10-localhost-followup.csv) used 454,272 tokens plus 55,248 in automatic review. The [release and video follow-up](m10-release-followup.csv) ran from 03:12:09.614 to 03:21:26.182 MYT. It used 9,375,473 tokens, including 9,308,514 cached input tokens, plus 920,688 in automatic review. The GitHub wrap-up is a separate turn whose completed usage is pending.

## Release and video · 19 December 2026 MYT

[Live game](https://train.sinkalan.com/) · [M09](https://train.sinkalan.com/?m=9) · [Deployment and recovery](../hosting/README.md) · [MP4](m10-astra-bay.mp4) · [Cover](m10-cover.jpg) · [Suggested post](m10-post.txt)

The V2 game tag ep01-m10 is 9bd51d278a12c52917b10a11928eedfaf4c69b41. Local record tag ep01-m10-record is 48459abce2d9319dc4ecdbc1b8fa692fa1a6ab98. Verified the record rebuild, all seven checksums, both local comparison games, the published files and live controls. Only the nine public site files were deployed. No Git push or social post.

Chrome 159 on an RTX 3080 Ti via ANGLE OpenGL rendered the live standalone game at 1600 × 900. Measured 120 animation intervals per section during a seated ride. Departure averaged 59.51 FPS, tunnel 60.00 and seaside 60.00. The respective p95 intervals were 16.8, 16.7 and 16.7 ms. This is one desktop GPU run. The earlier SwiftShader measurements remain separate.

The 54-second post uses a scripted wide camera in the M10 game and fixed simulation time. Recording-only changes include 70° and 72° fields of view, camera cuts, greater window clearance, no HUD and first and last titles. The game soundscape was rendered offline with 10 dB gain and fades. The video uses 1920 × 1080 H.264 at 60 FPS and 48 kHz stereo AAC. Retried blank captures before encoding. All 3,240 frames decoded. No black frames or freezes of at least 0.55 seconds detected. Peak decoded audio was −6.6 dB. MP4 SHA-256 b3883163800e7479a35de07c4d67ceb6753ac9929458ba9cc273af9e55edd099.

### GitHub wrap-up · 19 December 2026 MYT

The release integration uses the exact game files from `ep01-m10` and combines the existing GitHub history with the archived milestone replays and media. The clean build matched the live JavaScript and the live timeline matched the recorded release hash. The M01 and M10 exporter rebuilds and all saved checksum manifests passed. Headless Chrome opened the M10 window seat, cycled V, departed with E and T, and switched between the two M10 record builds. These are automated checks. The earlier user approval covered deployment.
