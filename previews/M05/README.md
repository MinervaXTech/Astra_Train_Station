# V2 M05 · Station soundscape · awaiting player review

Work began 2026-12-14 20:54:01 MYT (first project check). Goal is gentle synthesized surf, coastal wind and distant rail ambience with gesture-gated playback, mute and no duplicate sources. The existing world and walk stay in place.

Last approved game tag is ep01-m01 at 962d6f72eebf20cfaeebc56adce1d6b07d0f252d. It predates the V2 camera. The immediate comparison is the unconfirmed M04 candidate, V2 commit 0505561d3142be0d238ee62398fdbc2098f34a29 with previews/M03/train.patch then previews/M04/coast.patch. Its production bundle is index-BOBN_deS.js. No acceptance is inferred for earlier previews.

Model is GPT-6 Codex. Account plan label unavailable. This development turn is open. Its completed-turn usage and the final code cutoff are pending. Count cached input within input and separate follow-up checks and packaging from development. No acceptance, tags or publication.

## Candidate

Latest game edit was 2026-12-14 20:56:13 MYT (file time, pending final code turn cutoff). The [patch against M04](sound.patch) has SHA-256 `4f91b7c6459c0f59164c8649ce8fe82d2feb86f75d622077e80a5847fb62cb3b`. Applying it to a fresh copy of M04 reproduced index.html and the full src directory byte for byte.

- `src/sound.js` creates one Web Audio context on the first eligible gesture. It filters generated stereo noise into rolling surf, foam, breeze and distant rail rumble, with faint motor tones. Modulation runs on the audio clock. There are no new per-frame tasks or audio files.
- `src/main.js` connects the canvas and mute button before the existing pointer-lock handler.
- `index.html` adds the [bottom-right control](controls.png). M works while the mouse is captured. The button shows the next action. Mute persists across same-tab reloads if session storage is available. Muting fades the mix without restarting sources. Hiding the page suspends audio.

## Automated checks

Local Chrome started with zero contexts. A W press and a canvas click each started playback on separate loads. Repeated keys, clicks, pointer lock, mute and unmute kept a single context with 14 source starts in each active page. The analyzer read zero after mute with either control. A muted reload stayed silent through movement until unmute. An unmuted reload waited for input again. Switching tabs suspended and resumed the context. The pagehide cleanup test closed it.

Offline Web Audio renders of 48 seconds each at 44.1 and 48 kHz measured about −32 dBFS RMS per channel with peaks below −15 dBFS. The rail layer measured about 14 dB below the main wash. Noise varies by launch. These tests do not confirm subjective loudness on a particular speaker.

Both production builds passed with the existing Vite bundle-size warning. Compressed JS went from 158.91 to 159.88 kB. Two runs per build in M04/M05/M05/M04 order replayed the same walk and turn in headless Chrome with SwiftShader, 640 × 360 and synchronous readback. The M05 context was running. Median time over 60 timed frames per version was 48.6 ms in M04 and 49.05 ms in M05. This short software-rendering check cannot establish hardware performance.

The scripted walk on both versions reached the same front (Z 18.48) and side (X −2.925) train stops and slid along the train. The right edge, platform ends and shelter deck stops also matched. Opening and return views kept identical draw calls and triangle counts.

## Player review pending

First open the local game, check for silence, then click the platform and listen through several swells. Next check M and the button after Esc, reload in both states, and walk and turn while listening for interruptions or repeated layers. No player confirmation has been recorded.
