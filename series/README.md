# Making Astra Train Station with Astra 6.3

Open [Episode 1 · First playable station](ep01-m01/index.html) in a desktop browser. The two buttons load the earlier draft and the approved game in the same view. Press W after clicking the platform. Each game also opens separately with no server or package install. Extract the entire folder first if you received a ZIP.

## Milestone replays

The [public timeline](https://train.sinkalan.com/) opens on M10 and includes the earlier nine games. Download the folders for the offline comparisons.

| Milestone | Replay and record |
| --- | --- |
| M01 · First playable station | [Comparison and usage](ep01-m01/index.html) |
| M02–M04 · First-person station, train and loop | [Timeline and usage](../milestones/README.md) |
| M05 · Scenic train journey | [Comparison and usage](ep01-m05/index.html) · [Walkthrough](m05-scenic-journey.mp4) |
| M06 · Cinematic Coastline | [Comparison and usage](ep01-m06/index.html) · [Window-seat ride](m06-cinematic-coastline.mp4) |
| M07 · Astra Bay station | [Comparison and usage](ep01-m07/index.html) · [Station development](m06-station-work.md) |
| M08 · Station materials | [Comparison and usage](ep01-m08/index.html) · [Visual comparisons and videos](../previews/ep01-m08/README.md) |
| M09 · Scene realism | [Comparison and usage](ep01-m09/index.html) · [Development and walkthroughs](m09-work.md) |
| M10 · Cinematic journey | [Comparison and usage](ep01-m10/index.html) · [Eight matched views](m10-preview/index.html) · [Development and video](m10-work.md) |

## Episode 1 recording notes

**Opening line** — “It took seven minutes to get a train station on screen. The trickier part was getting movement to feel right.”

Show the same walk in both builds. The first used speed 4.5 and eight live lamps. Quick taps could disappear between frames. Testing led to better keyboard handling, speed changes and a performance pass. The approved version uses speed 20, grouped track pieces, a static glow on the platform and a resolution check at startup. The user confirmed smooth movement and the collision stops at the train and right edge. The last message requested a further walk to both ends. No separate manual result was logged for that request.

| Episode 1 checkpoint | Elapsed | Time in turns | Astra tokens | Of which cached input |
|---|---:|---:|---:|---:|
| First playable delivery | 7m 03s | 7m 03s | 743,070 | 711,168 |
| Final code delivered | 19m 00s | 14m 37s | 3,655,861 | 3,578,240 |
| Including follow-up checks | 28m 10s | 14m 50s | 3,877,589 | 3,799,296 |

The rows are cumulative. The final game code took 86 model calls over 11 turns. The 3,655,861 tokens break down into 3,578,240 cached input, 55,747 fresh input and 21,874 output. New input includes tool results and other context. Output includes model reasoning tokens. Neither subset should be added a second time. Eight automatic review calls account for **279,852** more tokens in a separate session. Including them gives **3,935,713** through final code and **4,157,441** through follow-up checks.

The local model field was `gpt-6.3-astra` in Codex for VS Code. The creator identified the account as ChatGPT Plus. These local token counts include repeated context. They cannot establish a charge, a remaining allowance or a percentage of a plan.

The clock starts on 13 December 2026 at 15:21:34 MYT. Final code delivery ended at 15:40:34. The last follow-up ended at 15:49:44. Elapsed time includes the gaps between turns. Time in turns sums the recorded task durations and includes tool runs and approval waits. The automatic reviews overlap that time. Times are rounded independently to the nearest second. This record excludes the later series setup, the overnight gap and time spent outside the logged turns.

## Evidence and replay

- [Turn-by-turn counts](ep01-m01/usage.csv) are derived from individual response usage records. The exporter checks each turn against its cumulative counter. [The turn labels and scope](ep01-m01/milestone.json) describe what changed. Raw chat, user IDs and session logs stay outside the project.
- [The approved source](ep01-m01/after-source.zip) is pinned to commit `962d6f72eebf20cfaeebc56adce1d6b07d0f252d` and annotated tag `ep01-m01`. The separate record tag is `ep01-m01-record`. An annotated tag can be moved deliberately. The commit ID and [SHA-256 checksums](ep01-m01/SHA256SUMS) make drift detectable.
- [The initial source](ep01-m01/before-source.zip) is a reconstruction from the visible edits. Its rebuilt JavaScript filename matched the recorded `index-cL1Jv13K.js`. The original draft binary was unavailable for a byte comparison. The final `index-CaAuqIa9.js` and HTML matched the existing production files byte for byte.
- Reproduction uses pinned code and dependencies. Another model run may write different code. Browser hardware can also affect resolution and frame rate.

To edit a historical game without touching your current work, extract its source ZIP into a new folder. Run `npm ci`, then `npm run dev` there. Both source ZIPs include full code and setup instructions.

## Verify the saved milestone

The game itself uses Node and npm. The optional record tools use Python 3.10+, Git and Linux. The original environment had Node 22.22.1, npm 9.2.0, Three.js 0.187.0 and Vite 8.4.2. Run the following from the repository root. The first command checks local files. The second builds both versions in temporary folders with the lockfile. It may need the npm registry. It leaves the working game alone.

```bash
(cd series/ep01-m01 && sha256sum --check SHA256SUMS)
python3 series/export.py ep01-m01
```

To recheck the counts on the original machine with the original local session logs, run

```bash
python3 series/usage.py 2026-12-13T15:21:34 2026-12-13T15:49:45 | diff - series/ep01-m01/usage.csv
```

No differences should appear. Logs are matched by exact project path and MYT time interval. Only completed turns in this range are counted. Avoid overlapping sessions for this project when measuring a milestone. The CSV remains readable if the local logs are later removed.

## Future episodes

Use a new name for every approved snapshot, for example `ep01-m02` or `ep02-m01`. Keep working on the main game files. Original tags and recorded folders stay in place.

1. Record the start time, goal, model, account label and previous game's full commit ID before changing the game. Keep a short change log and test the same walk on both versions.
2. After the user accepts the game, identify the last completed code turn and the cutoff after playtesting. Exclude packaging and later work. Commit the game files explicitly and create a new annotated tag. Never force an existing tag.
3. Create a new folder in `series` matching that tag. Use the existing `milestone.json` as a template. Set `commit` to the new full ID and `before_commit` to the previous game ID. Only the first reconstructed draft uses a patch. Capture usage with `python3 series/usage.py START END` into the new folder's `usage.csv`. Supply full MYT timestamps. Check the CSV and set one label per turn plus the last code turn number. If data is unavailable, say so and keep the game tag. Never infer exact token usage from text length.
4. Run `python3 series/export.py NAME --save` once. Run it again without `--save` to verify. The exporter rejects a reused record. It supports this project's single-bundle Vite layout with assets under `src`. Revisit it if the project gains other asset directories or split bundles.
5. Open the new comparison and check both versions. Record the folder in a second commit with the annotated tag `NAME-record`. For a code comparison use `git diff OLD_TAG NEW_TAG -- src index.html package.json package-lock.json`. For older exporter versions use the matching record tag in a separate worktree. Store a second copy of the package separately if you need protection from local disk loss.

A prompt for the next session is “Start the next Astra Train Station milestone from ep01-m01. Record timing and usage separately. Preserve the approved version, make only the named change and guide me through one test at a time.”
