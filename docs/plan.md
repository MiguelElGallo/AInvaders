# AInvaders • version one plan

Build a self-contained, original browser arcade shooter in the public MiguelElGallo/AInvaders repository. A consultant with a briefcase takes the last train to work and ends up defending the city from AI. Launch straight into an animated arcade title screen, ready to play with one action. No account, install or saved record.

## Technology decision

| Candidate | Strength for this game | Trade-off |
| --- | --- | --- |
| [Phaser](https://phaser.io/oss/docs/phaser/concepts/physics/arcade) | Arcade Physics has groups and colliders. [Input](https://phaser.io/oss/docs/phaser/concepts/input) handles pointers. | A scene and physics engine is more than these upright hit boxes need. |
| [PixiJS](https://pixijs.com/8.x/guides/components/renderers) | GPU rendering, texture management and a scene graph suit a bigger fleet. | Adds a renderer dependency while leaving most game rules to us. |
| [Canvas 2D](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas) and browser modules | Cache the skyline, draw a small fleet and mix sharp logos with blocky art directly. | We own input cleanup, hit testing, scaling and timing. Cover them explicitly in tests. |

Use the last option with a 60 Hz simulation independent of display refresh. No production dependencies or backend. Put only the static game in `game/` and use relative asset URLs for subpath hosting. Test in Node and Playwright. Deploy the reviewed build to GitHub Pages from main.

## Art direction and play

- Fill the viewport with a deep star field, pixel planets and a layered, neon office skyline framing the rooftop. Design a custom dimensional pixel wordmark, glowing mint start button, pixel hearts, clear controls and an always legible score and wave. Compose portrait and landscape separately.
- Draw the suited consultant with shades, a bright tie and briefcase. Animate running, recoil, muzzle flashes, orbital bobbing, mechanical legs and particle breakups. Display 14 AI marks including OpenAI, Anthropic, Mistral and Grok using locally bundled [Lobe Icons](https://github.com/lobehub/lobe-icons) SVGs with their notice and a brand disclaimer. Use [high resolution buffers](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio) and [nearest neighbor](https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/imageSmoothingEnabled) only for the pixel layers.
- Defend the roof across endless waves. Each fleet sweeps and descends in rippling lanes. Dodge telegraphed return fire. A hit or a breach costs one of three lives, with a grace period and a retreat on breach. Chain quick eliminations for a capped multiplier. Clear the fleet to advance, increasing pressure within playable limits. Show final score and offer an immediate restart.
- Support arrows or A/D, hold Space to shoot, Enter to start, P or Escape to pause. Provide touch movement and fire, an audio switch, pause and fullscreen where supported. Generate short chip sounds after interaction. Pause and clear held controls on focus loss. Respect reduced motion for decorative animation.

## Scope of scores

V1 keeps the current run in memory only. Restarting resets it. V2 could save a device best on game over in [localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) under `ainvaders:best:v1`. Validate nonnegative safe integers, take the maximum, tolerate unavailable storage and offer reset. GitHub Pages projects share an origin. A public leaderboard would be a separate project requiring server-side validation of runs and abuse controls.

## Delivery sequence

1. Review the plan before writing the game and record changes.
2. Implement visuals, simulation and controls. Exercise boundary cases, scoring, waves, damage, restart, pause, resize and touch. Check rendered screens at desktop and mobile sizes and inspect the actual SVGs.
3. Independently review the result for playability, visual quality and correctness. Record findings, fix and retest. Include controls, asset credits, a screenshot and a reproducible local start command.
4. Publish to the new public repository, run CI, deploy and play a smoke test against the hosted build. Verify the served files match the reviewed version.
