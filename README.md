# Astra Train Station · Episode 1

A small Three.js scene with a stationary train, a walkable platform, and a fixed-angle third-person camera. The sky is an original SVG. The platform catches highlights from the lights. There are no real-time reflections.

## Run locally

Use a desktop browser with WebGL 2 and a keyboard. This project uses Node.js 22.12 or newer and npm. If you need Node.js, install the LTS version from [nodejs.org](https://nodejs.org/) and reopen your terminal.

1. Open a terminal in the folder containing `package.json`. On this computer you can run

   ```bash
   cd "$HOME/Desktop/Astra Train Station"
   ```

2. On a fresh copy, install the packages from the lockfile. This step needs an internet connection. Skip it if the dependencies are already installed.

   ```bash
   npm ci
   ```

3. Start the local development server.

   ```bash
   npm run dev
   ```

4. Open the **Local** link Vite prints in the terminal, usually [http://localhost:5173/](http://localhost:5173/). Keep the terminal open while playing. Opening the HTML file directly skips Vite and prevents the imports from loading.

Press **Ctrl+C** in the terminal to stop the server. For future sessions, start with step 3 from the project folder.

## Controls and checks

| Key | Movement |
| --- | --- |
| W | Forward, away from the camera |
| S | Backward, toward the camera |
| A | Left, toward the tracks |
| D | Right, toward the lamps |

- Hold **W** to walk along the train. The camera should keep the player in view.
- Reload the page to reset. Hold **A** until you reach the left edge, release it, then hold **W**. The train's front corner should stop you. Move right a little with **D**, then try **W** again.
- Beside the train, hold **A** to check its side. Hold **W** and **A** together to slide along it.
- Hold **D**, **W**, or **S** long enough to reach the right edge or either end. The character should stay on the platform.

## Files

- `index.html` provides the canvas and background.
- `src/main.js` handles input, movement, collision, camera, and rendering.
- `src/station.js` builds the station, train, player, and lights.
- `src/sky.svg` contains the sunset and clouds.
- `package.json` lists dependencies and the development command.
- `package-lock.json` records the versions npm installs.
- `.gitignore` excludes downloaded packages and generated builds.

## Game-making series

[Episode 1 · Play the before and after versions](series/ep01-m01/index.html) in your browser, or open that file directly from the project folder. The [series guide](series/README.md) includes recorded time, model usage, source archives and the process for preserving future milestones.
