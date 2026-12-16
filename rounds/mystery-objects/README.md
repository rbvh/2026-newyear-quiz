# What on earth is it?

Five selected objects in a dark green museum-cabinet theme. Teams describe each object’s use; the historical name is optional. The fly catcher is worth **3 points** and comes fifth; each other object is worth **1 point**.

| Object | Use |
| --- | --- |
| [Permanent wave machine](https://hennepinhistory.org/collection-item-of-the-week-perm-machine/) | Heating clamped sections of treated hair to give it a lasting wave or curl |
| [Portable diptych sundial](https://www.metmuseum.org/art/collection/search/188859) | Telling the time from the sun |
| [Dental key](https://wellcomecollection.org/works/ccre335r) | Pulling out a tooth by gripping it and turning the handle |
| [Ear trumpet hearing aid](https://collection.sciencemuseumgroup.org.uk/objects/co77857/ear-trumpet) | Collecting sound and directing it into the ear to help someone hear |
| [Clockwork fly catcher](https://www.futuremuseum.co.uk/collections/life-work/social-history/home-life/housekeeping/victorian-fly-catcher) | Catching flies using a clockwork-driven rotating drum |

**Reveal answer** or **Space** shows the name as the large heading, its use underneath, and the source credit. The permanent-wave answer includes a historical illustration of a similar machine in use. **Enlarge object** opens the shared zoom/pan viewer. Returning to a question hides its answer. Timers default to off.

The fly-catcher answer includes a local **38-second Oxford museum demonstration with sound** (`media/fly-catcher-oxford.mp4`). Press **P** or use its native controls; the clip stays sealed until reveal. Hiding the answer or leaving the slide stops playback. Source: [Oxford museum Eccentricity film](https://www.youtube.com/watch?v=yOzi8nnCRCM&t=149s), excerpt **2:29–3:07**, produced by The Film and Video Company for the Museum of the History of Science (2011). It demonstrates a similar Japanese trap, rather than the specific Future Museum specimen.

`round-plan.json` records the five approved IDs, their order, stable question IDs and scoring override. `catalog.js` and `pool-2026-12-13.json` retain the selected source records and the former nocturnal/marrow-scoop metadata needed to upgrade older saved quizzes. Only photographs used by the finished round remain bundled. The candidate gallery, discarded photographs and recovery scripts were moved outside the project during cleanup.

`round.js` registers the stable `set-8` slot and upgrades untouched older placeholders or replaced objects. Host edits, notes, timers and deleted questions remain intact. `presentation.js`, `theme.css` and `assets/cabinet.svg` provide the slides. Media credits, original image URLs, licences and museum records remain in each retained object record. The original source game is [Mystery Object](https://timelypuzzles.com/play/mystery-object/).

Run checks from the quiz root:

```sh
node --test tests/quiz-rounds.test.cjs
```
