# Astra Train Station · Cinematic Coastline

[Play M06 from a window seat](https://train.sinkalan.com/assets/ep01-m06/game.html#window) · [Start on the platform](https://train.sinkalan.com/assets/ep01-m06/game.html) · [Offline preview and recording](previews/ep01-m06/)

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
3. Face along the tracks. W moves forward, S backs up, and A and D strafe. Turn right toward the lamps and press W again. You should move toward the lamps. Looking up or down should keep your feet on the platform.

## Review the M02 shelter

1. Compare the opening view with the [platform approach](previews/approach.png). On a narrow screen, turn a little to the right to see the whole canopy.
2. From a reload, keep the mouse still. Walk forward with W for about 1.2 seconds until you reach the right-hand branch of the yellow paving. Strafe right with D into the bay. Look up at the sign brackets and rafters, then turn toward the bench and sea for the [view under the roof](previews/shelter.png).
3. Walk into the columns and bench head-on and diagonally. Check that you can slide clear, then follow the tactile tiles back to the main platform.
4. In the browser performance panel, compare frame times looking along the platform and across the water after the initial resolution adjustment. The preview images were captured at 1600 × 900. Slower devices may render at reduced resolution.

## Test collisions

Reload before each check to reset your position and view. Keep the mouse still for these checks.

- Hold A until you reach the left edge. Release A and hold W. You should stop at the front corner of the train.
- Hold W for about 1.5 seconds, release it, then hold A. You should stop beside the train. Add W to slide along it.
- Hold D for a second. You should stop at the right edge. Hold W for six seconds, then S for seven seconds. You should stop at each end without falling.

The camera, input and collision logic live in `src/main.js`. Station geometry is in `src/station.js`, procedural surfaces are in `src/materials.js`, and the sky, water, shoreline and lighting are in `src/coast.js`.

## Game-making series

[Episode 1 · Play the before and after versions](series/ep01-m01/index.html) in your browser, or open that file directly from the project folder. The [series guide](series/README.md) includes recorded time, model usage, source archives and the process for preserving future milestones.

Open the saved comparisons locally for [M05](series/ep01-m05/index.html) and [M06](series/ep01-m06/index.html). The [milestone folders](milestones/) separate development usage from follow-up testing. The early V2 previews use their original numbering. The approved M06 preview is in [previews/ep01-m06](previews/ep01-m06/).
