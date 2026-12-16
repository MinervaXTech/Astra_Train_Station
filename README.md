# Astra Train Station · Astra Bay

[Play Astra Bay](https://train.sinkalan.com/assets/ep01-m07/game.html#bay) · [View the empty platform](https://train.sinkalan.com/assets/ep01-m07/game.html#platform) · [Start by the window](https://train.sinkalan.com/assets/ep01-m07/game.html#window)

The Astra Bay station redesign keeps its M06 project title. The release uses `ep01-m07` to preserve [M06 Cinematic Coastline](https://train.sinkalan.com/assets/ep01-m06/game.html#window) and its [offline preview](previews/ep01-m06/).

Press **T** to ride. Click or drag to look around. From the platform, walk with **WASD**, press **E** at a door and use **F** beside a bench to sit or stand. You can walk between all three cars during the trip.

## Start locally

Use a desktop browser with WebGL 2 and a keyboard. This copy uses Node.js 22.12 or newer and npm.

1. Open a terminal in the Version 2 folder.

   ```bash
   cd "$HOME/Desktop/Astra Train Station V2"
   ```

2. On a fresh copy only, install dependencies with `npm ci`. Skip this step if they are already installed.
3. Start the development server.

   ```bash
   npm run dev -- --host 127.0.0.1 --port 5193 --strictPort
   ```

4. Open [the local game](http://127.0.0.1:5193/) in a browser. If the server is already running, just open that address. Stop the server with Ctrl+C in its terminal.

## Test the camera and movement

1. Click the scene. Move the mouse left and right through a full turn. The train and sun should leave the frame and return together. The sun should appear only once per revolution.
2. Look up and down. Pitch should stop at 80° in either direction without flipping. Press Esc to release the pointer. Click again to resume. If the browser blocks mouse capture, hold the left mouse button and drag to look.
3. Face along the tracks. W moves forward, S backs up, and A and D strafe. Turn right toward the water and press W again. You should move toward the railing. Looking up or down should keep your feet on the platform.

## Explore Astra Bay

Start at the root URL for the original straight walk. Open a fresh tab with `#bay` for the lighthouse and station clock, `#platform` to watch the train return, or `#window` for a seat in Car 1. The game reads these shortcuts on page load.

Walk beside the tactile paving toward the train. Press E beside an entrance and wait for both the platform gates and train doors to open. Use the yellow side path to reach the open lookout.

## Test collisions

Reload before each check to reset your position and view. Keep the mouse still for these checks.

- Hold A until you reach the left edge. Release A and hold W. You should stop at the front corner of the train.
- Hold W for about 1.5 seconds, release it, then hold A. You should stop beside the train. Add W to slide along it.
- Hold D for a second. You should stop at the right edge. Hold W for six seconds, then S for seven seconds. You should stop at each end without falling.

The camera, input and collision logic live in `src/main.js`. Station geometry is in `src/station.js`, procedural surfaces are in `src/materials.js`, and the sky, water, shoreline and lighting are in `src/coast.js`.

## Game-making series

[Episode 1 · Play the before and after versions](series/ep01-m01/index.html) in your browser, or open that file directly from the project folder. The [series guide](series/README.md) includes recorded time, model usage, source archives and the process for preserving future milestones.

Open the saved comparisons locally for [M05](series/ep01-m05/index.html) and [M06](series/ep01-m06/index.html). The [milestone folders](milestones/) separate development usage from follow-up testing. The early V2 previews use their original numbering. The approved M06 preview is in [previews/ep01-m06](previews/ep01-m06/).
