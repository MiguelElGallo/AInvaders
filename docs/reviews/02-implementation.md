# Implementation review

Two independent reviewers exercised the browser build and inspected the implementation. One focused on playing and reading the screen. The other checked timing, controls and resizing. The following findings were resolved before publication.

| Finding | Change | Verification |
| --- | --- | --- |
| A tap could begin and end between simulation ticks. | Queue initial presses until the next tick and empty the queue on pause. | A zero-duration Space press now earns 100 points in the controlled 1200 × 800 test. |
| A collapsed viewport could produce unbounded sky generation. | Bound the drawing dimensions and cap the computed aspect ratio. | Collapse the field to height zero, restore it, then fire and score. |
| White logos and shots were hard to distinguish over the planet. | Dim the sky during play and add local contrast behind active robots. | Inspected portrait and landscape scenes with the fleet passing over the planet. |
| The skyline competed with the player and key hints. | Lower the central buildings and improve contrast behind the consultant and controls. | Reviewed the opening on desktop, tablet and phone layouts. |
| Part of the briefcase disappeared at the left edge. | Match the movement limit to the sprite and align the muzzle. | Checked the new boundary and repeated narrow and wide wave clears. |

A reviewer reached wave two with 5,600 points and two lives using Enter, arrows and Space. A browser regression test also clears the first wave solely with keyboard input. Other browser checks cover all 14 marks loading, sound controls, automatic pause, two simultaneous touch pointers, cancellation, rotation, game over, restart and reload. The simulation tests include a final kill on the same tick as an incoming hit.

Desktop and phone-size checks in Chromium, Firefox and WebKit confirmed the game starts, scores and pauses. The touch tests use browser emulation. Physical phones were outside this test run.

## Follow-up for a future leaderboard

The tighter phone formation can be easier to sweep with continuous fire. Keep a future best score personal to the device unless playfield differences and score verification have been addressed. Version one writes no scores to storage.
