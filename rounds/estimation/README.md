# Predict the finish

Three standalone estimation questions occupy `standalone-2`, `standalone-4` and `standalone-8`. Each uses the midnight-blue/lime broadcast theme and a local H.264/AAC video with sound, so playback works offline. There is no separate quiz countdown.

| Block | Attempt | Automatic freeze | Result |
| --- | --- | --- | --- |
| 2 | Taylor Maurer sticks notes to her face in one minute | 7 seconds into the trimmed clip | 60 sticky notes |
| 5 | Nobuyuki Suzuki and Masayasu Yagi catch marshmallows with chopsticks in one minute | 7 seconds into the trimmed clip | 43 marshmallows |
| 8 | David Rush folds and launches a paper plane that must fly two metres | 1 second into the clip | 6.15 seconds |

Press **Play opening**, **P** or **Space**. Playback pauses automatically for teams to predict the final total. The closest team wins. Press **Play the finish**, **P** or **Space** to continue through the filmed result; the answer appears when the clip finishes. These keys also pause/resume during either section. **Restart opening** hides the answer and re-arms the freeze. **Replay attempt** plays the whole clip without freezing. Navigating away, opening a dialog or leaving the tab pauses playback. Returning to the question starts fresh. The native video controls are visible, including play/pause, volume and the seek bar. Scrub forward to skip ahead; moving past the automatic freeze continues into the finish, and seeking to the end reveals the result. Scrubbing back before the freeze re-arms the opening pause. Seeking while paused keeps the clip paused. The dedicated opening/finish/replay controls still work.

`round.js` contains the questions, answers, media paths and `estimation` settings. `freezeAt` and `endAt` refer to seconds in the **trimmed local file**. `seconds` is the duration of the actual attempt. `playback.js` owns playback and save migrations; `presentation.js` renders and mounts the player.

Files and first-frame posters live in `../../media/estimation/`. `sources.json` records links, trim offsets, results and SHA-256 hashes. The sticky-note clip covers source 0:19–1:36, retaining the complete one-minute countdown and final result caption. The marshmallow clip covers 0:03–1:17, retaining the start, edited attempt footage and closing caption confirming 43. It is not continuous real-time coverage. Both posters and freeze points hide the final result. Original aspect ratios and captions are retained.

Sources:

- [Guinness: Taylor Maurer’s sticky-note attempt](https://www.youtube.com/watch?v=iXp2fIxIAx4)
- [Guinness: the marshmallow-catching attempt](https://www.youtube.com/watch?v=Ynv3r2BRuG4)

Answers refer to these filmed attempts, not the current records. The sticky-note attempt is the full-minute version, not the shorter Silvio Sabba clip. All three are callbacks for the separate [ultimate round](../live-finale/README.md), which follows the eight regular blocks.

The [paper-plane clip](https://www.youtube.com/watch?v=hfLUkv4Gvq8) retains the first nine seconds, including the final stopwatch. `measure: 'time'` asks for elapsed seconds and hides any attempt-duration label that would give away the answer. The two-metre requirement is always visible. The folding diagram opens in the shared full-screen photo viewer, which pauses playback. The diagram defines our live challenge's classic-dart pattern; it is not presented as the unpublished official single-plane diagram.

Revision 26 replaces only the untouched old finale placeholder in slot eight with paper planes, preserving host notes and timer edits. The live finale is now a new segment after the regular blocks. An existing save is backed up as `midnight-quiz-before-ultimate-v26`.

Revision 25 replaces the original frisbee and balloon questions in browser saves and imports when their question, answer, media and timing settings still match the defaults. Host notes, custom durations and custom supporting text are preserved; edited attempts and deleted questions remain untouched. Existing browser saves are backed up as `midnight-quiz-before-live-records-v25`. Round and question IDs stay stable. The discarded frisbee and balloon assets were moved outside the project during cleanup; the stable-ID upgrades remain available for older saves.

Earlier migrations: revision 15 filled untouched estimation placeholders; revision 16 shortened the original frisbee/balloon freezes to seven/four seconds.

Checks:

```sh
node --test tests/quiz-rounds.test.cjs rounds/estimation/tests/playback.test.cjs
```
