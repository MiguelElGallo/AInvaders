# AInvaders

[**Play AInvaders in your browser**](https://miguelelgallo.github.io/AInvaders/)

One consultant. Three lives. Fourteen AI logos coming for the rooftop. Keep your briefcase in hand, dodge the red shots and see how many waves you can survive.

[![AInvaders gameplay with animated AI logos and a suited consultant defending a neon skyline](docs/preview.webp)](https://miguelelgallo.github.io/AInvaders/)

## How to play

| Action | Keyboard | Touch |
| --- | --- | --- |
| Start, resume or retry | Enter | Tap the green button |
| Move | Left and right arrows or A and D | Hold a direction |
| Shoot | Tap or hold Space | Tap or hold Fire |
| Pause | P or Escape | Tap pause |
| Sound | M | Tap the speaker |
| Fullscreen, where available | F | Tap the expand icon |

Press **Start game** or Enter to hear the [original 8-bit soundtrack](game/assets/audio/rooftop.mp3). The title screen stays quiet until you play. The speaker button or M mutes both the music and the sound effects. Pausing stops the music and resuming picks up where you left off.

A red glow warns you when a shot is coming. Some enemies aim at your position when the warning starts, so keep moving. Getting hit or letting the fleet reach you costs a life. A blue shield gives you a moment to recover.

Each hit on an enemy earns 100 points. Destroy the next one within 1.5 seconds to increase the multiplier, up to 5×. Clear the entire formation to start the next wave. You keep your points across waves. Restarting or reloading resets them. Version one has no saved high scores.

## How waves get harder

| Wave | Enemies | Wide screen | Narrow screen |
| --- | ---: | ---: | ---: |
| 1 | 14 | 2 rows | 3 rows |
| 2 | 21 | 3 rows | 5 rows |
| 3 | 28 | 4 rows | 6 rows |
| 4 and up | 35 | 5 rows | 7 rows |

From wave three, watch for two red warnings at once. The second robot fires straight down and can block your escape. Paired attacks become more frequent in wave five. Movement, descent and enemy fire keep speeding up through wave 13. After that, the game continues at maximum difficulty.

See wave four on a [wide screen](docs/wave-4.png) or a [phone in portrait](docs/wave-4-portrait.png).

## The fleet

OpenAI, Anthropic, Gemini, Mistral, Grok, Claude, DeepSeek, Perplexity, Qwen, Meta, Microsoft Copilot, xAI, NVIDIA and Cohere. Each robot carries a vector mark with animated pixel claws and legs.

This is an independent arcade parody. The featured names and logos belong to their respective owners. See [asset credits and licenses](docs/credits.md).

## Run locally

Serve the static game from the repository root with Python 3.

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory game
```

Open [localhost on port 4173](http://127.0.0.1:4173/). The game needs no build, API key or external asset server.

## Test and deploy

Use Node.js 24 and Python 3. Playwright starts the local server for the browser tests.

```sh
npm ci
npx playwright install chromium
npm test
npm run test:browser
```

To test a published build, set `GAME_URL` to the game URL including its trailing slash. [GitHub Actions](.github/workflows/arcade.yml) tests pull requests. After the tests pass on main, it publishes only the contents of `game/` to GitHub Pages.

The [plan](docs/plan.md) covers the framework comparison and an option for a future device high score. See the [plan review](docs/reviews/01-plan.md) and [implementation review](docs/reviews/02-implementation.md) for the acceptance checks and findings.
