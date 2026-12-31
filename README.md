# Star Eater · Eclipse

A WebGL 2 gravity roguelite. Open `public/index.html` to play offline. Devices without WebGL 2 use the same game with simplified Canvas graphics. The feedback service needs HTTPS and the Vercel function. Progress, unlocks and records are saved locally per browser origin. Sign-in is only for feedback.

## Flight controls

- WASD, arrows or drag to apply thrust. Release to coast. Hold X or center the touch stick to brake. Dash with Space, Shift, right-click or the dash control. Release steering to auto-aim.
- Collect 24 objects to charge a burst. Press E to hit nearby enemies and clear incoming fire.
- Hold a gold rift for 1.15 seconds to gain a core, recover health and charge your burst.
- Choose a mutation with 1–3. Press Escape or P to pause.

Expedition ends after three suns. Endless continues with stronger bosses. The daily trial rotates modifiers at midnight UTC with a standardized starting build. It awards four cores the first time you reach level six that day on this browser. The flight log lists unlocks.

## Deploy

Use the repository root in Vercel. The game is served from `public` and the API from `api/suggestions.js`. Vercel installs the dependency in package.json. Run `npm test` with Node.js 22+ for simulated gameplay and mocked submission checks.

## Enable feedback

1. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), create a Web application client. Add the exact origins of the deployed app, including `https://stareater.vercel.app` and `https://stareater-git-star-eater-3d-star-eater.vercel.app` when testing that preview. Audience settings must allow your players. The game uses a JavaScript callback and needs no Google client secret.
2. Create a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new) limited to Star-Eater12/StarEater with Contents read and write. Set an expiration and rotate it before it expires. Never commit it.
3. Set GOOGLE_CLIENT_ID and FEEDBACK_GITHUB_TOKEN in [Vercel](https://vercel.com/star-eater/stareater/settings/environment-variables) for production and only the trusted preview branch. Keep the token sensitive. Redeploy after changes.
4. Sign in through Send an idea. Only publish content you want permanently public. Verify an intended submission in [suggestions.txt](https://github.com/Star-Eater12/StarEater/blob/player-feedback/suggestions.txt). This archive branch is separate from application branches and should never be merged into them.

No Google profile fields are written to the file. The function checks the Google ID token, validates the post and retries conflicting file updates. It keeps a one-minute per-account cooldown in each warm function instance. For higher traffic, add a shared rate limit. At 940 KB, rotate the archive manually before accepting more posts. Without configuration the form stays offline and gameplay works.
