# Star Eater 3D

Pilot a black hole through three solar systems. Collect blue matter and planets, ram hostile ships, and choose a mutation every time you level up. Defeat the suns at levels 4, 8 and 12 to finish a run.

The game renders perspective 3D graphics with WebGL 2. Steering stays on a single orbital plane. The first sun grants a defensive moon and the second adds a plasma cannon. Both bonuses last for the current run.

## Play locally

Use a browser with WebGL 2 and hardware acceleration enabled.

Open `public/index.html` in a browser, or run this command from the project root and visit [localhost:8000](http://localhost:8000).

```sh
python3 -m http.server 8000 --directory public
```

On Windows, use `py -m http.server 8000 --directory public`.

| Action | Controls |
| --- | --- |
| Move | WASD, arrow keys or drag |
| Dash | Space, Shift, right-click or the DASH button |
| Choose a mutation | 1, 2, 3 or tap a card |
| Pause | P, Escape or the pause button |

Dash through a sun to damage it. Between attacks, move away from its core. Cores earned during a run buy permanent upgrades in the forge. Saves use browser local storage and stay on the origin where you played. A new hostname starts with a separate save.

## Deploy from GitHub

1. Create an empty GitHub repository. Upload the extracted project contents so that `public/` and `vercel.json` are at the repository root.
2. Open [Vercel New Project](https://vercel.com/new) and import the repository.
3. Keep the root directory at `./` and select **Other** if asked for a framework. Click **Deploy**.

The configuration uses `public` as the output directory and skips the build. There are no packages, API keys, environment variables or backend services to configure.

## Development

- `public/index.html` contains the game canvas and interface.
- `public/style.css` styles the menus and HUD.
- `public/game.js` contains the simulation, controls, sound effects and save system.
- `public/space.js` draws the scene with instanced 3D meshes, procedural shaders and a perspective camera.
- `tests/smoke.cjs` exercises the game logic using a simulated browser environment.

Run `node tests/smoke.cjs` with Node.js 18 or newer. The test checks startup, progression, boss fights and saved upgrades. It does not test browser rendering.
