# Star Eater · Eclipse

A WebGL 2 gravity roguelite. Open `public/index.html` to play offline. Devices without WebGL 2 use the same game with simplified Canvas graphics. The feedback service needs HTTPS and the Vercel function. Progress, unlocks and records are saved locally per browser origin. Sign-in is only for feedback.

## Flight controls

- WASD, arrows or drag to apply thrust. Release to coast. Hold X or center the touch stick to brake. Dash with Space, Shift, right-click or the dash control. Release steering to auto-aim.
- Collect 24 objects to charge a burst. Press E to hit nearby enemies and clear incoming fire.
- Hold a gold rift for 1.15 seconds to gain a core, recover health and charge your burst.
- Choose a mutation with 1–3. Press Escape or P to pause.

Expedition ends after three suns. Endless continues with stronger bosses. The daily trial rotates modifiers at midnight UTC with a standardized starting build. It awards four cores the first time you reach level six that day on this browser. The flight log lists unlocks.

## Eclipse update

Music starts after interaction. Adjust the music level and sound effects independently under Audio. Beyond the Horizon is the default score. Select the sector mix for adaptive music. Audio preferences and previous unlocks share the existing local save. Fonts are served locally with their licenses.

| Threat | Counter |
| --- | --- |
| Scout | Ram it before contact. |
| Gunner | Evade the targeting line or absorb shots with a moon. |
| Lancer | Sidestep the locked amber line, or ram the ship to bring dash cooldown down to 0.4 seconds. |
| Weaver | Violet mines arm after 1.15 seconds. Dash through one for charge and a planet, or clear the area with a burst. |
| Carrier | Leave room for two drones when its hull breaks. |
| Drone | Keep moving to avoid its weaving approach. |
| Warden | Ram its shield or use a fully charged burst to break it. |

The first mutation costs 52 XP. Subsequent costs are calculated in `evolutionCost`. Patrols introduce new behaviors during each sector. Boss fights bank up to 18% of the next level. Forge tiers cost 5, 14 and 28 cores.

## Deploy

Use the repository root in Vercel. The game is served from `public` and the API from `api/suggestions.js`. Vercel installs the dependency in package.json. Run `npm test` with Node.js 22+ for simulated gameplay and mocked submission checks.

## Enable feedback

Open the production feedback screen directly at [Send an idea](https://stareater.vercel.app/#feedback). The official Google Identity Services button opts into browser-mediated sign-in where supported, with popup support on other browsers. A retry replaces the button while retaining the current draft. Signed-in state applies only to the open form. A successful account selection never publishes anything by itself. After deployment, verify the signed-in confirmation and leave without publishing unless you intend to post.

1. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), create a Web application client. Add the exact origins of the deployed app, including `https://stareater.vercel.app` and `https://stareater-git-star-eater-3d-star-eater.vercel.app` when testing that preview. Audience settings must allow your players. The game uses a JavaScript callback and needs no Google client secret.
2. Create a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new) limited to Star-Eater12/StarEater with Contents read and write. Set an expiration and rotate it before it expires. Never commit it.
3. Set GOOGLE_CLIENT_ID and FEEDBACK_GITHUB_TOKEN in [Vercel](https://vercel.com/star-eater/stareater/settings/environment-variables) for production and only the trusted preview branch. Keep the token sensitive. Redeploy after changes.
4. Sign in through Send an idea. Only publish content you want permanently public. Verify an intended submission in [suggestions.txt](https://github.com/Star-Eater12/StarEater/blob/player-feedback/suggestions.txt). This archive branch is separate from application branches and should never be merged into them.

No Google profile fields are written to the file. The function checks the Google ID token, validates the post and retries conflicting file updates. It keeps a one-minute per-account cooldown in each warm function instance. For higher traffic, add a shared rate limit. At 940 KB, rotate the archive manually before accepting more posts. Without configuration the form stays offline and gameplay works.

## Tidal growth

Each pickup expands the horizon and its pull. Planets count as six shards for growth and suns as sixty. Satellite shards orbit their planet until stripped by the gravity field. Destroyed ships leave a fragment that spirals inward, replacing one normal drop. The first three patrols are fixed, then each non-daily run shuffles the sector rosters.

The Forge keeps existing ranks and core balances. All six upgrades have five ranks. Tidal Lock turns planets into attacks, Echo Burst repeats a burst after 0.52 seconds, and Storm Relay strikes ships when a rift is sealed. Daily trials ignore these upgrades.

With the optional sector mix on HTTPS with Web Audio, Helios uses Orbital Drift and the next two sectors use separate 16-second sections of sectors.mp3. The 120 BPM mix reacts to threat, combos, burst and build. A ring marks beats during combos of four or more. Local file playback falls back to Orbital Drift.


## The Last Sun

At level 12, dash through The Last Sun. Below half health, look for the two gaps in its volleys. They rotate 60 degrees each time. Expedition victory is saved before the 36-second cinematic starts. Skip or press Escape to go to results. Endless continues without the film.

[Preview the ending (spoilers)](https://stareater.vercel.app/#last-sun) without awarding a win. The finale uses the gameplay WebGL renderer with a deterministic 36-second timeline. The Earth surface map comes from the original finale. Without WebGL 2 the game falls back to a matching 24 fps render. The orbital view uses compressed distances and enlarged planets for legibility. Both paths use the same captions and music mixer. Gameplay planets use individual seeds for surface detail and color.

## Worlds

Open Worlds in the main menu. Drag to turn a planet, scroll to zoom, and use the arrows to change the planet index. The URL fragment includes an eight-digit hexadecimal system seed and a zero-based planet index. For example, open `#world-0011AABB-9` for a pelagic world. Launch expedition begins a standard run with the default core, the selected planet in the background and that same world as the first planet in the collectible sequence. The seed fixes planet types, radii and surface patterns. Spawn positions, rewards and combat remain independent. Daily trials derive their planet sequence from the UTC date.

The WebGL 2 renderer computes terrain, clouds, ice, bands, ocean highlights and atmospheric scattering from object-space coordinates. Canvas fallback uses simpler illustrative surfaces. Existing browser saves use the same key and stay local to each origin.

## Ship art

Open `Art/Falcon.blend` in Blender 4.3 or later to inspect the full-detail interceptor. To regenerate the original asset and browser mesh from the source script, run `blender -b --factory-startup --python-exit-code 1 --python Art/fighter.py` from the repository root. This overwrites the Blend file and public/falcon.js. Close-range fighters use five material groups from that mesh, while small ships use the lightweight procedural geometry.
