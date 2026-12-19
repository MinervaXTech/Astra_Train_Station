# M09 · Astra Bay Scene Realism

Started 2026-12-18 20:05:10.134 MYT from local turn metadata. First local clock reading 20:05:14 MYT. Model field `gpt-6.3-astra`. Account label unavailable.

Approved source in Astra Train Station V2 is ep01-m08 at 886ce60b78629c28c865185d111c4f396d0ef585. V2 game files matched the tag before work. The M08 preview concept matches m06-astra-bay-concept.png byte for byte.

Goal — compare the same platform entrance arrival in both builds. Improve vegetation, hillside homes, coastal water and atmospheric depth, station construction and contact shadows under warm afternoon light. Preserve the walk, boarding, seats, gangways and scenic loop. Local development pending review.

## Working build

The initial scene changes were applied to Astra Train Station V2 at 2026-12-18 20:13:59.524 MYT. The [full source patch](m09-preview/station.patch) now includes automatic boarding below. No commit, tag, record export or deployment for M09. All prior previews and approved tags remain intact. No package changes. The [local comparison](m09-preview/index.html) and [offline arrival](m09-preview/play.html#bay-arrival) are in this workspace.

The [completed development turn](m09-development.csv) ended 2026-12-18 20:15:43.732 MYT. Its 45 calls used 3,753,731 tokens. Input of 3,730,437 includes 3,606,553 cached and 123,884 fresh. Output was 23,294. Nine review calls used 328,048 separately. Localhost setup and subsequent follow-ups are excluded.

## Visual progression

- The first M08 capture showed repeating flat crowns, a uniform street and bright stripes on the horizon. M09 adds tapered trunks and branch forks, layered leaf sprays and lower complexity beyond the two terraces closest to the walk. Small gardens and house foundations use soft contact shading.
- After the first render a two-storey house hid the ridge. A lower house on the approach, varying levels across three stepped rows and a taller tree line now let the eye follow the slope. The houses have tiled hip roofs, rain leaders, framed sliding windows, balconies and shutter panels. New retaining wall details include anchor plates and service runs.
- The coastal pass added rock wetness and broken foam, approximate lighthouse and hull reflections, layered ridges and blue haze. A subsequent pass corrected stretched hill shading. A lower afternoon sun gives longer shadows. The platform has more contact shading, varied stone wear, bracketed conduits, sign frames and gate hardware. Train glazing shares the existing station capture.
- Compared with the [concept](m09-preview/concept.png), the car paint is still clean and uniform. Leaf sprays show thin edges from oblique views. The coastline retains angular rocks and layered outlines. Glass uses a static environment and the water uses approximate silhouettes. Neither captures every moving object.

## Matched captures

Both versions used Chrome WebGL at 1600 × 900, 62° vertical field of view and 1.54 m eye height. Captures use the game camera with HUD hidden, resolution tuning disabled and the train and water stepped to 38.3 s. The train was arriving at Z 17.6870125 on the 39 s trip. The optional live entrance view starts four seconds before parking. The original start and other links still work.

| View | X | Z | Yaw (rad) | Pitch (rad) | M08 | M09 |
|---|---:|---:|---:|---:|---|---|
| Entrance | -1.22 | 28.45 | -.145 | -.026 | [Before](m09-preview/m08-bay.png) | [After](m09-preview/bay.png) |
| Facing down the track | -1.22 | 28.45 | 0 | -.038 | [Before](m09-preview/m08-arrival.png) | [After](m09-preview/arrival.png) |
| Hillside | -1.70 | 20.40 | .75 | .22 | [Before](m09-preview/m08-homes.png) | [After](m09-preview/homes.png) |
| Coast | 1 | 21 | -1.15 | -.18 | [Before](m09-preview/m08-shore.png) | [After](m09-preview/shore.png) |
| Cab | -1.70 | 20.40 | .286 | -.066 | [Before](m09-preview/m08-train.png) | [After](m09-preview/train.png) |

## Initial scene checks

- The nine scripted walking checkpoints matched ep01-m08. Passed nine doorways, 36 gate motion samples, 84 seat positions, parked and moving gangways, both route transitions from all three cars and the platform, repeated loops, reboarding, input fallbacks and 10,000 randomized riding steps.
- Built the V2 working files and a clean patch replay from the M08 tag. Both produced identical HTML and JavaScript. Reverse patch check passed. Vite reported its bundle size advisory at 690.46 kB, 188.81 kB gzipped.
- Verified all five local image pairs and divider at 1280 and 390 px. The offline game started at the entrance and completed the arrival. The regular bay link also loaded.
- Chrome 159.0.8154.58 headless on RTX 3080 Ti via ANGLE Vulkan at 1600 × 900. Live standalone M09 arrival sampled 120 animation frame intervals, averaging 59.95 fps with median 16.7 ms and 95th percentile 21.4 ms. This is one desktop run. No lower-end device measurement.

| Instrumented entrance at 1600 × 900 | M08 | M09 |
|---|---:|---:|
| Initialization, single navigation | 1.37 s | 1.51 s |
| Parked median / p95 | 1.8 / 2.4 ms | 1.9 / 2.3 ms |
| Arrival median / p95 | 2.2 / 3.0 ms | 2.3 / 3.1 ms |
| Parked draw calls | 103 | 108 |
| Parked triangles | 349,247 | 420,591 |
| Arrival draw calls including refreshed shadows | 149 | 156 |

Instrumented measurements used 80 steps of 25 ms per state with one pixel readback after each render. They measure update and rendering cost separately from browser presentation. The user subsequently confirmed the scene looks nice.

## M09 continuation · automatic boarding

Started 2026-12-18 20:49:31 MYT (first clock reading). The user liked the visual preview and asked to keep door changes in M09. The [preceding follow-ups](m09-followup.csv) cover local serving, the visual check and door discussion, separate from development.

Goal — open all nine doorways and their platform gates together on parking. Wait for boarding, close the whole set with E from aboard and keep T for the trip. Protect occupied thresholds and reopen on the next arrival. The approved baseline remains ep01-m08.

The automatic boarding file cutoff was 2026-12-18 20:52:09.727 MYT in V2. The [incremental patch](m09-doors.patch) goes from the visual draft to the automatic boarding draft. That change is included in the current full patch.

All train doors and platform gates share a single 1.15 s animation. They open after parking and on an ordinary parked start. While aboard, E closes or reopens all doors, including while seated. T starts the trip after E and waits for full closure. The original T shortcut for sending the train from the platform remains available. No timer closes the doors. An occupied doorway blocks both commands.

### Automated verification of the door update

- Checked both leaves at each of the nine entrances and corresponding gates over 13 samples. Checked arrival locks, a 60 s dwell, threshold protection, reversal, waiting for T, reopening after a full loop and walking out.
- The original M08 walk enters an automatically opened doorway in M09 at checkpoint five. With that same passage opened manually in M08, all nine positions and car numbers match.
- Passed all nine exits and reentries, 84 seat positions, both gangways, three rides with 1,170 position samples, 10,000 randomized riding steps, seated E and T, both route transitions, platform dispatch, reboarding and mouse fallback checks.
- Production output matched a clean full patch replay. The 690.68 kB bundle (188.90 kB gzipped) retains Vite's size advisory. Checked the served comparison and arrival in Chrome at localhost port 5173, including the transition to “All doors open”. The entrance averaged 60.0 fps over 120 live arrival intervals on the same machine. The earlier parked timings predate automatic opening.
- The user confirmed automatic opening. No manual closing or ride result was supplied. No new tag or publication.

## M09 continuation · lighting and materials

Started on 18 December 2026 MYT. First local clock reading 20:54:53 following the repository checks. The user confirmed automatic opening. The [door development turn](m09-doors-development.csv) ran 20:49:27.090 to 20:53:00.371 MYT. The interrupted acknowledgement had no completed turn usage.

Goal — review the supplied renderer, physics and asset projects and improve realism on the existing WebGL 2 game. Preserve local offline play and automatic boarding, with no new dependencies. Use ep01-m08 for milestone comparison and the door draft for additional visual checks.

The updated game file cutoff is **2026-12-18 21:01:00.553 MYT**. [Project review](m09-rendering-review.md) · [Lighting changes since the door draft](m09-lighting.patch) · [Full patch from M08](m09-preview/station.patch) · [Lighting slider](m09-preview/light.html). The game changes are already applied in Astra Train Station V2. All five views were recaptured with the existing camera settings. The earlier M09 views and M08 tag are preserved.

The new render uses a linear HDR buffer with multisampling, depth-based occlusion, sun scattering through the station shadows, reflections on the paving, two scales of bloom and a final tone curve. Weathering follows the train. The cab glass, paint, lamp intensity, rail bases, pillar corrosion and retaining wall were refined. An early pass obscured the lighthouse and left heavy deposits on the windscreen. The final version limits the scattering distance and reduces the glass deposits.

### Latest automated checks

- A tunnel join in car 3 initially showed an average 1.026 channel-level difference. The exterior trim was responding to the change of sun in the tunnel. Cabin lighting now takes over on those surfaces inside the portals. Both joins passed in all cars and on the platform with a maximum mean channel difference below 0.012.
- Passed all 117 door and gate checks, boarding through every entrance, 84 seats, gangways in motion, 10,000 randomized riding steps, repeated scenic circuits and pointer lock fallbacks. Inspected the tunnel, sunset and return from a seat. A resize to 899 × 503 reported no WebGL error.
- Production files matched the clean patch replay. Vite's bundle advisory remains at 706.57 kB, 193.95 kB gzipped. Verified both local comparison pages, five pairs each, at 1280 and 390 px. The live game reached “All doors open” after the arrival.
- On Chrome 159, RTX 3080 Ti, 1600 × 900, the latest live arrival averaged 59.8 fps over 120 animation frame intervals. Median was 16.7 ms and p95 was 20.5 ms. No measurements for integrated graphics or phones. In the instrumented comparison the harness opened all nine M08 doors for parity with M09. Each sample includes one pixel readback.

| 80 samples per state | M08 | Current M09 |
|---|---:|---:|
| Parked with all doors open, median / p95 | 4.0 / 6.1 ms | 3.7 / 8.2 ms |
| Arriving, median / p95 | 2.4 / 3.1 ms | 3.3 / 3.9 ms |
| Parking view draw calls | 193 | 202 |
| Arrival draw calls including shadow update | 149 | 160 |

User review of this lighting pass is pending. This development turn has no completed usage record yet. The previous development exports and follow-up CSV are separate. No publication or tag.

### Close-up revision · 18 December 2026, 21:42:43 MYT

M09 continues from the lighting draft. Review the aisle, crew compartment, windscreen and hillside at player height against the four supplied screenshots. Keep ep01-m08 as the milestone comparison and use the preceding draft for matched close-ups. The completed lighting development turn is in m09-lighting-development.csv. Its cached tokens are included in input.

Game code cutoff for this revision was 2026-12-18 21:53:52.647 MYT in Astra Train Station V2. The [incremental patch](m09-details.patch) applies over the lighting draft. The [full M08 to M09 patch](m09-preview/station.patch) replayed cleanly from ep01-m08, matching both the source and production output. The Vite bundle is 718.10 kB, 198.66 kB gzipped, with the large chunk advisory. Packages are unchanged.

- The [matched close-ups](m09-preview/close.html) compare the preceding M09 lighting draft with the current revision. They approximate the four reference views at 766 × 861 with the same camera transform and door state in each pair. The original five landscape pairs still compare M08 at 38.3 s against M09.
- The [concept image](m09-preview/concept.png) shows a cream train with high paired lamps and a framed center door. These replace the broad dark mask and low headlights. The front glazing reveals the cab and the window in the crew door now looks through to the rails, with a console, meters, chair, blind, latch, signs and seals. The center door is visual detailing. The existing platform door controls are unchanged.
- The shared coach geometry now distinguishes chrome, woven seat cloth, diffusers and enamel. Added seat contours, strap brackets, vinyl grain, pole-foot shading and directional light through the windows at the stop. Trees have branching trunks, irregular sprays and nearby geometric leaves. Houses vary in curtains, siding, balconies, drains, eaves and utility fittings.

| Close-up | Camera XYZ in metres | Yaw / pitch in radians | Doors |
|---|---|---|---|
| Hillside | -2.59, 1.54, 28.8 | 1.205 / .23 | Open |
| Nose | -2.64, 1.54, 21.45 | .39 / -.054 | Open |
| Aisle | -5.05, 1.684, 15.29 | 0 / -.127 | Closed |
| Crew door | -5.05, 1.684, 14.52 | π / -.147 | Closed |

### Automated verification for the close-ups

The first tunnel test caught a rear console and cab lining protruding beyond the original bounds. Shortening those pieces restored both route transitions at the original times. The maximum mean RGB channel change across all eight transition checks was under 0.012 on the 0–255 scale. The browser suite passed 117 door and gate checks, a 60 s open dwell, threshold blocking, all nine boarding points, 84 seat positions, gangways in motion, 10,000 randomized walking steps, repeated trips and pointer lock fallbacks. Keeping the first room visible through the front windows while culling the closed rear rooms cut arrival draw calls from 248 to 190 in the instrumented test.

Chrome with Vulkan on RTX 3080 Ti, 1600 × 900. The instrumented sample covers 80 draws with a pixel readback per state and opens all M08 doors for the parked comparison.

| Measurement | M08 | Revised M09 |
|---|---:|---:|
| Parked median / p95 | 4.2 / 6.8 ms | 3.9 / 4.9 ms |
| Arrival median / p95 | 2.0 / 2.6 ms | 3.6 / 4.5 ms |
| Parked draw calls | 193 | 206 |
| Arrival calls including shadow update | 149 | 190 |

The live Chrome preview averaged 60.0 fps in both the arrival and parked aisle views over 120 animation intervals each. Median 16.6 ms in each, p95 17.6 ms arriving and 17.8 ms in the aisle. The packaged arrival opened all doors. The optional [aisle link](m09-preview/play.html#aisle) starts aboard with the doors closed. The ordinary start keeps automatic opening. All three comparison pages passed image loading, slider and width checks at 1280 and 390 CSS pixels after shortening the landscape footer. These checks used a desktop GPU. Mobile and integrated GPU frame rates remain unmeasured.

The trees still reveal flat sprays from some angles, and curtain folds, cloth and chrome reflections remain procedural. The rear cab has an opaque end panel. The crew gauges are static. The current development turn has no completed usage measurement yet. User review is pending. No new milestone, tag or publication.

### Cabin exposure revision · 18 December 2026, 21:56:45 MYT

Continue M09 from the close-up draft. Match the supplied open-door view, reduce the brightness of the fixtures and balance ambient and direct light while keeping the outdoor exposure. The [completed close-up development turn](m09-details-development.csv) ran from 21:42:20.598 to 21:55:50.781 MYT. Cached input is part of total input.

Game code cutoff was 22:00:35.884 MYT. The [incremental cabin patch](m09-cabin.patch) applies to the close-up draft. A clean [full patch](m09-preview/station.patch) replay from ep01-m08 produced the same source and production bundle as V2. Vite's large chunk advisory remains at 720.49 kB, 199.56 kB gzipped. No dependency changes.

- Used the fascia and column coordinates from the station to shade the cabin, with additional warm indirect light from the platform. The aperture follows the same eased travel as the door panels. Added falloff beneath the racks, softer vinyl and steel reflections and two visible tubes per ceiling diffuser. The exposed shore and station retain the existing camera exposure and sun.
- [Cabin comparison](m09-preview/cabin.html) uses matched 1067 × 861 renders in the previous and current M09 drafts with HUD hidden. The parked aisle uses XYZ −5.204, 1.684, 15.99 m, yaw .043 and pitch −.17 radians, approximating the supplied view. The frame's mean encoded luma fell from 129.25 to 90.19 using FFmpeg signalstats on a 1066 × 860 crop. These values describe the rendered pixels only. Other pairs show closed doors, a window seat bay, tunnel and sunset.
- Automated checks passed across all nine doors, platform gates, 84 seats, walking between cars, 10,000 randomized riding steps, repeated circuits and pointer lock fallbacks. The largest mean channel difference across the eight tunnel transition checks was below 0.012. Instrumented 1600 × 900 draws with readback took 3.9 ms median and 5.1 ms p95 parked and 3.7 ms median and 4.5 ms p95 arriving on the RTX 3080 Ti.
- Live Chrome at 1600 × 900 averaged 60.0 fps across 120 intervals for each of the open aisle and arrival, with p95 of 17.0 and 17.2 ms respectively. The new [open aisle](m09-preview/play.html#open-aisle) link showed all doors open, E closed them, and the ordinary arrival opened them automatically. All four comparison pages passed image and slider checks at 390 and 1280 CSS pixels. No phone GPU measurement.
- The cabin still approximates indirect illumination and rail reflections. Visual acceptance and the completed usage record for this turn are pending. M09 remains local and untagged.

### Local preview recovery · 18 December 2026, 22:04:24 MYT

The previous foreground preview process exited with status 143. Port 5173 was free. Started a temporary user service named astra-m09-preview.service bound to 127.0.0.1, serving only series/m09-preview. No startup entry was installed. An independent Chrome check loaded the open-aisle URL, created the canvas and reached “All doors open”. User confirmation is pending. Game code and cutoff unchanged. The [cabin development turn](m09-cabin-development.csv) ended at 22:02:01.195 MYT. Cached input is a subset of input. This local server follow-up has no completed usage record yet.

### Platform reference review · 18 December 2026, 22:09:47 MYT

Check the material finish in the supplied platform view with the doors open. Keep the M09 build and ep01-m08 comparison in place. The [previous localhost follow-up](m09-localhost-followup.csv) is measured separately from development with cached input counted within input.

### Release · 18 December 2026 MYT

The user requested deployment after the Codex session ran out. The pole wear request from 22:09 made no code change and is not in this release. It has no completed usage record. Claude Code prepared the release; its usage is not measured here.

While testing, the user reported the T prompt missing after boarding and sitting. With the doors open the prompt only named E. It now reads “E to close doors, then T to ride”. Prompt code cutoff 23:15:17 MYT. The E then T order is unchanged.

V2 tags: ep01-m09 (recorded game), ep01-m09-release (deployed build), ep01-m09-record (record). The exporter rebuilt the ep01-m09 record with matching checksums.

Automated checks on the live site: all nine released files and the root matched staging. Checked nine timeline entries, the M08/M09 comparison, M01/M07/M08 selection, M08 reload, automatic doors on arrival, and E then T while standing and seated. In one headless Chrome Vulkan configuration a WebGL context loss at startup left the platform unlit, also seen with M08. OpenGL and SwiftShader rendered correctly. User confirmation of the live build is pending.

### Walkthrough video · 18 December 2026 MYT

Saved [the X walkthrough](m09-walkthrough-x.mp4) locally. It runs 59.15 s at 1080p60 with the game ambience, raised 9 dB. Rendered from the ep01-m09-release source with a controlled camera, fixed time steps and the normal movement, F, E and T controls. The only source addition was a read-out of game state for the camera script. Game prompts were replaced by larger captions and a site address was added at the end. Full decode found no black or frozen sections. Packaging is outside development usage.

Added [a wider recording](m09-walkthrough-x-wide.mp4) after the user found the first one zoomed in. Same route and duration. For the video only, vertical field of view is 70° on the platform and 72° aboard (game 62° and 64°), and the seated camera sits .28 m further from the window. The deployed game is unchanged.

### GitHub push · 19 December 2026 MYT

Verified the deployed M09 bundle against a fresh build of V2 release tag `ep01-m09-release`. All seven files in the M09 record passed their saved checksums. At 00:36:18 MYT GitHub reported `31a2ea009d6005ce1f1164b783619d5cf579ac66` at `first-person`. The push includes the M08 and M09 game changes and revised README controls. The published game files match the local release tag byte for byte. Development records, original tags, draft support-pole changes and walkthrough videos remain local. This review and push are follow-up work. The completed usage is in the [GitHub follow-up CSV](m09-github-followup.csv).

At 00:39:46 MYT on 19 December 2026, verified GitHub `main` at merge commit `9849d97aeba58cf743e3c80b5593dcd830cca162`. The merge tree matches the published `first-person` branch. The merged game built successfully and its JavaScript matched the live M09 bundle byte for byte. The merge adds no new game changes. The website was already deployed.

The GitHub follow-up CSV includes the 00:33 push and the 00:38 merge verification as separate turns. Their combined total is 4,976,255 tokens, plus 720,238 in automatic review. The exporter could not recover a complete measurement for the earlier walkthrough production. These measurements are outside game development usage.
