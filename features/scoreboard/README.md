# Teams and scores

The team setup slide follows the title. Enter team names, then choose **Save & start**. Blank rows are ignored; up to sixteen teams are supported.

The scoreboard stays in the top-right header across all rounds. Teams are stacked vertically; long line-ups scroll inside the panel. Use **+1 / −1** or **+½ / −½** to change a score by whole or half points, or click the score and enter any total, including negative scores and half points. Press Enter or click away to save a typed score. The leading team is highlighted when totals differ.

Choose **Teams & scores** to edit the line-up and return to the slide you were hosting. Renaming a team keeps its points. **Reset scores** is on the setup slide. **Undo** restores the last team or score change, including removals and resets; thirty changes are retained.

Teams, totals and Undo history are saved in this browser under `midnight-quiz-teams-v1`, separately from quiz content and exports. Reloading keeps them. Other tabs at the same address receive changes. Directly opened files and a local web server have separate browser storage. If browser storage is unavailable, scoring continues in memory and the panel shows a notice.

All scoring is manual, including confidence wagers and ultimate-round results. Apply each result to the team’s total using the header controls.

`model.js` handles persistence and score history; `ui.js` renders the panel and setup slide; `theme.css` reserves header space without covering the questions. Run the model checks with `node --test features/scoreboard/tests/model.test.cjs`.
