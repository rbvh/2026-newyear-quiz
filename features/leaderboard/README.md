# Final leaderboard

The finish slide ranks the saved teams by their current scores and celebrates the champion with a trophy and a brief confetti burst. It subscribes to the same score store as the header, so manual edits, half points, negative totals, Undo, renames and other-tab updates appear immediately.

Equal scores share a place using competition ranks: 1, 1, 3. Tied teams retain their setup order. Two champions are named together; larger ties show the number of joint champions, with all names highlighted in the ranked list. An empty scoreboard offers team setup and returns here after saving.

The animation runs when entering the slide or changing the winning team(s). Editing the same champion's score does not restart it. Reduced-motion mode displays a static trophy. Long lists scroll inside the panel on a TV; mobile layouts stack the champion and standings vertically.

`leaderboard.js` owns ranking and presentation; `theme.css` provides the finish palette, layout and animation. The leaderboard adds no separate saved state. Navigating away unsubscribes its score listener and cancels its animations. The optional Originle tiebreaker still follows this slide; return to see the updated results.

```sh
node --test features/leaderboard/tests/ranking.test.cjs features/scoreboard/tests/model.test.cjs
```
