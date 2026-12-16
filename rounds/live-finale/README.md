# The ultimate round

This separate live auction follows all eight set/standalone pairs, after the paper-plane prediction in block eight. It is not preceded by another set of five. `quiz-data.js` schedules it with `slot: 'finale'`, before the normal finish and optional Pakistan tiebreaker. The picker gives it its own FIN group.

Each slide shows a large still from the earlier video, the challenge rules and a timer. There are no team, bid, stake, count or judging fields. Nominate champions, run the auction and judge the result aloud. Highest count wins sticky notes and marshmallows; lowest time wins paper planes. Each winning team gets one attempt. Apply points manually in the persistent header scoreboard. The host decides the points live; the slides specify no fixed stake.

| Challenge | Clock | House rules |
| --- | --- | --- |
| Sticky notes | 60-second countdown | One champion, both hands allowed. Prepare notes with the sticky edge ready. Hands away at the buzzer, wait five seconds, then count those still attached to the face. |
| Marshmallows | 60-second countdown | Two champions, two metres apart. One throws one marshmallow at a time; the other catches in the air with chopsticks, then deposits it in a bowl. No hand/body assistance or floor catches. |
| Paper plane | Stopwatch, stopped at release | One champion. Flat A4, hands away at the start. Use the supplied classic-dart diagram. Stop at release. The plane must cross a line two metres from launch before touching the floor. |

**Start attempt**, **Space**, **P** or **T** starts immediately. For the count challenges, the button/keys pause and resume; the clock ends at sixty seconds. The sticky-note slide then prompts the five-second hold. For paper planes, the second press captures launch time; compare it with the agreed bid and check the flight distance yourself. A separate Pause button lets the host interrupt the stopwatch without recording a release. **Reset** returns the clock to its starting value.

Opening the picker, help or editor, switching tabs or navigating away pauses a running attempt. Returning to a challenge retains its clock for the current page session. Reloading clears those temporary clocks; team totals already entered in the header scoreboard remain saved. Start and end cues follow the app's sound-effects mute setting.

Use identical supplies for each attempt. These countdowns, distances and scoring are party rules, not a claim to reproduce every Guinness evidence requirement. The diagram is a new drawing of a classic dart, informed by the diagram in the [related three-plane Guinness challenge](https://www.dsauk.org/wp-content/uploads/2021/05/Individual-Challenge-Fold-and-Throw-3-Paper-Planes-v2.pdf). The [public single-plane summary](https://www.guinnessworldrecords.com/news/2026/5/evolution-of-the-paper-plane-flight-and-how-far-its-actually-possible-to-throw-one) confirms flat A4, no early touching, a prescribed design and the two-metre flight.

## Stills

Frames are extracted unchanged from the local prediction videos. They belong only to the finale, so the earlier guessing questions retain their spoiler-free posters.

| Asset | Local video and timestamp | Frame |
| --- | --- | --- |
| `assets/sticky-notes-covered.jpg` | `media/estimation/sticky-notes.mp4` · 63.000 s | Taylor Maurer with her face covered in yellow notes, after the attempt |
| `assets/marshmallows-catch.jpg` | `media/estimation/marshmallows.mp4` · 18.667 s | Thrower and catcher with a marshmallow in flight |
| `assets/paper-plane-fold.jpg` | `media/estimation/paper-plane.mp4` · 5.500 s | David Rush finishing the folded plane |

Credit: Guinness World Records footage. Original video links and trim offsets are recorded in `media/estimation/sources.json`. Revision 35 updates former bundled finale posters in saved quizzes and imports, preserving custom pictures and other edits.

`round.js` contains challenge rules and still metadata; `controller.js` supplies the host-led timer through `createTimer` and retains the former auction-controller API for compatibility; `presentation.js` handles the slides and temporary clock state.

```sh
node --test tests/quiz-rounds.test.cjs rounds/estimation/tests/playback.test.cjs rounds/live-finale/tests/finale.test.cjs
```
