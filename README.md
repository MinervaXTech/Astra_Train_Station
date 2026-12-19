# Astra Train Station · Astra Bay

Ride a three-car train from a fictional Japanese coastal station, through tunnels and out along the sunset coast. M10 adds carriage lighting, window reflections and adjustable camera motion.

[Play the ten-milestone timeline](https://train.sinkalan.com/) · [Start on the platform](https://train.sinkalan.com/assets/ep01-m10/game.html#bay) · [Start by the window](https://train.sinkalan.com/assets/ep01-m10/game.html#window)

## Run locally

Use Node.js 22.12 or newer and a desktop browser with WebGL 2 and a keyboard.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. Append `#bay` for the platform or `#window` for a seat in Car 1. To lower rendering quality, use `?quality=low` before the fragment. `npm run build` creates the production build in `dist/`. The exact deployed source is tagged `ep01-m10`.

## Take a ride

1. Click or drag to look around. Walk with **WASD**.
2. Walk through an open entrance. Press **F** beside a seat if you want to sit.
3. Press **E** to close the doors, then **T** to depart. The doors and platform gates open again when you return.

Press **F** to stand, **V** to cycle camera motion and **M** to mute. Press **Esc** to release the pointer. You can walk through the gangways during the trip.

## Game-making series

The [series guide](series/README.md) links the milestone comparisons, source snapshots, development usage and verification. For the latest release, see the [M10 comparison](series/m10-preview/index.html), [offline game](series/m10-preview/play.html#bay), [record](series/ep01-m10/index.html) and [walkthrough](series/m10-astra-bay.mp4). Download the comparison folder before opening it in a browser.

[Original prompt excerpts](series/astra-games-original-prompts.txt) · [Project submission](series/astra-games-submission.txt) · [Hosting and rollback notes](hosting/README.md)
