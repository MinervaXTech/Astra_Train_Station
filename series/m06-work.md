# M06 · Cinematic Coastline

Started 2026-12-16T11:33:01.204+08:00 MYT. Model field `gpt-6.3-astra`. Account label unavailable.

Approved game baseline in Astra Train Station V2 is `ep01-m05` at `bd468a75d04d205e99d790ce1f999d20f4472b59`. The game files matched that tag before development. This checkout holds the series tools.

Goal — reveal a luminous sunset coastline from a window seat through gradual exposure, layered passing scenery, animated water and foam, hazy peaks, moving cabin light and gentle carriage motion. Keep the same Three.js assets, boarding, seating, gangways and return loop. Initially requested as a local preview. The production test and approval are recorded below.

## Development and local preview

The initial code cutoff was the V2 patch application at 2026-12-16T11:41:39.163+08:00 MYT. The later mouse fix sets the final code cutoff.

- The [M06 patch](m06.patch) applies to a clean copy of the approved game tag with `git apply /path/to/m06.patch`. It is already applied in V2. SHA-256 is `e6fdda0ed07294b98ab1deb30964bbc68c1cf0712ee9fef3306d9d87f11c7558`.
- [Offline game](m06-preview.html) and [window view](m06-window.png). The [local seated start](http://127.0.0.1:5194/#window) uses the normal Car 1 seat and F action. Press T for one full trip. The root URL retains the platform start. To restart the preview run `npm run dev -- --host 127.0.0.1 --port 5194 --strictPort` from V2.
- `src/main.js` keeps the original route distance and 39-second duration. It integrates an eased speed curve, adds small render-only suspension offsets and honors reduced motion. The seated HUD fades out while riding and returns on interaction or arrival. The window shortcut and normal start share gameplay.
- `src/station.js` adds a batched overhead line, a sunlit portal and exposure based on eye position. `src/sunlight.js`, `src/train.js` and `src/carriage.js` project the sashes, doorway glass and passing mast shadows across the existing cabin. The floor lighting includes an approximation of reflected light.
- `src/coast.js` and `src/scenery.js` broaden the curve, layer sunlit clouds and hazy ridges, anchor the displaced ocean to the rocks, and animate glints and foam. The lighthouse gains a balcony, railings and windows. Foliage and rocks use instancing. No additional render pass, package or external asset was added.

## Automated verification

- Applying the patch to a separate archive of the M05 game reproduced all working game files byte for byte. Vite 8.4.2 built identical HTML and JavaScript in the test copy and V2. Bundle `index-DjtrEzwK.js` is 650.93 kB, 173.05 kB gzip. The existing single-bundle size warning remains.
- An instrumented Chrome build with software WebGL and controlled time ran the same nine-position walk on M05 and M06. All positions matched, including the train front at z 18.48, side at x −2.925 and platform ends at z ±29.6.
- M06 passed all 84 seat positions, nine entrances, occupied doorway protection, door locking, gangway traversal in both directions, crossing all three cars at sea, 10,000 randomized movement steps, a seated circuit, platform departure and return, repeat rides, exit, reboarding, sound and look controls.
- Images on either side of the two hidden origin shifts in all three cars had a maximum mean absolute channel change of 0.190 out of 255. The platform comparison measured zero. Visual checks included the tunnel glow, coastal reveal, passing trees, moving interior shadows and lighthouse. Sampled coastal window views at 1024 × 576 used 30–41 draw calls. Player hardware frame rates remain unmeasured.
- Chrome loaded the standalone file on the platform. A live Vite run from the window shortcut completed departure, tunnel, seaside, second tunnel, arrival and stop. F returned the rider to the aisle. The first browser probe read the initial HTML before the module loaded. Waiting for the ride prompt resolved the probe. Adaptive resolution selected 480 pixels across for the 960-pixel software-rendered preview.

## Acceptance and usage

The [partial development export](m06-development-partial.csv) covers the first completed turn through 11:49:17.226 MYT. Its 4,758,024 input tokens include 4,649,733 cached. The completed development and playtesting figures are recorded below.

## Mouse look follow-up · 16 December 2026

At 13:55 MYT the player reported being unable to move the view with the mouse after clicking. Recheck the seated camera with actual browser mouse input, including when pointer lock is unavailable.


Chrome reproduced the failure with pointer lock blocked. The first click now immediately enables visible-pointer tracking if the browser prevents capture. Esc releases it. A left-button drag now stops on release without capturing the pointer. The two edited files are index.html and src/main.js. The revised M05-to-M06 patch above includes the fix and reproduces the working source. The latest game code cutoff is 2026-12-16T13:56:51.841+08:00 MYT.

Chrome checks passed for both camera axes during the seated ride with pointer lock enabled, rejected and unavailable. Drag, release, the full gameplay regression suite and the baseline walk passed. Verified the turned view in the live and offline previews with capture blocked. The revised Vite bundle is index-B3nVjtSw.js, 651.48 kB, gzip 173.26 kB. The production retest followed.

## Production test request · 16 December 2026 MYT

The player requested a live test before acceptance. The [completed development usage](m06-development.csv) covers the initial game work and mouse fix through 13:58:00.249 MYT. The 6,567,356 tokens comprise 6,544,507 input including 6,422,661 cached, plus 22,849 output. Automatic review used another 857,817 tokens. Production deployment, packaging and subsequent playtesting are separate from development.

Staged only the game HTML and its JavaScript bundle for the existing train site. The M05 homepage, earlier game paths, records and tags are unchanged. The stage uses the tested bundle and a relative asset URL with a noindex directive.

A local Chrome check of the staged release path loaded the separate script, turned the seated camera with pointer lock denied and reached the coast. The production preflight reported an expired AWS SSO session. Browser sign-in was requested and no files were uploaded at this point.

On 16 December 2026 at 14:17 MYT, AWS access succeeded. Published the [M06 production test](https://train.sinkalan.com/assets/ep01-m06/game.html#window) and its JavaScript bundle to the existing versioned train site. Refreshed only those two paths. The public HTML and JS matched staging byte for byte. The public homepage and M05 standalone HTML matched the earlier release. No source or usage records were uploaded.

Automated Chrome verification on the live URL loaded a seated rider in Car 1, checked mouse look with pointer lock blocked and reached the seaside after T. The player then tested the live game.

## Accepted and pushed · 16 December 2026 MYT

The player confirmed mouse rotation, the golden tunnel exit, parallax, water and reflections, interior lighting, train motion and walking between all three cars during the ride. The last completed playtest guidance ended at 15:01:17.788 MYT. Approval and the GitHub request arrived at 15:01:53.987 MYT. The approval and packaging turn is excluded.

The [GitHub game](https://github.com/MinervaXTech/Astra_Train_Station/commit/b7e2d9075bc1b1a35e367b5a24ed199d7fe8273d) is on first-person and tagged ep01-m06. The remote was at M04. The M05 game was replayed as d18e7a210db4824666227b001c0ca31d0dbb6170 to keep the local records private. Its game files matched the original approved M05 tag. The tagged M06 bundle matched the deployed JavaScript byte for byte.

The V2 comparison in series/ep01-m06 was rebuilt and verified. Both games loaded in Chrome. Local record tag ep01-m06-record points to 7bd6d518977a4d07043b3fdb45c5d7cb289491f8. The three exports in milestones/ep01-m06 separate development (6,567,356 tokens), follow-up testing (901,556) and deployment (4,918,154). Automatic reviews are separate. The local branch includes private records, so future game-only pushes should start from the GitHub branch.

## Preview saved · 16 December 2026 MYT

Saved [the preview folder](https://github.com/MinervaXTech/Astra_Train_Station/tree/2c4d927b5cd52a4e36e47ef50b5f2f690a168872/previews/ep01-m06) in a separate commit. The approved tag stays at b7e2d90. The [local ZIP](m06-preview.zip) includes the original offline game, window-seat shortcut, still, guide and [46-second ride](m06-cinematic-coastline.mp4). The recording used a controlled camera, fixed time steps and the original game ambience. The first OpenGL capture had intermittent rendering artifacts. The final Vulkan capture passed a complete decode, audio and sampled frame checks. Both offline starts loaded in Chrome. Preview packaging is outside the development and follow-up counts.
