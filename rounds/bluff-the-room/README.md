# Bluff the Room

The second set in the running order, replacing the archived Metal Band vs Roses round. The set has five questions:
baby, beard tax, oranges, Steininger's beard, and Michael Jackson's llama.

Players write a plausible bluff and give it to the host. The host reads the
bluffs mixed with the real answer; teams vote, then reveal the truth. Award
0.5 for choosing the truth and 0.5 for each other team that chooses your bluff,
with no maximum per question. Voting and scoring happen on paper.

Each question has one anonymous, lettered answer field per team, plus one extra.
Enter the teams’ bluffs and the real answer in any order; Enter moves to the
next field. The fields remain visible and editable alongside the truth and
photo/video after revealing. Team changes update the field count. Entries are
saved per question in this browser under `midnight-quiz-bluff-answers-v1`, so
they survive navigation and reloads. These drafts are separate from quiz exports.

- `round.js` contains the five questions and local answer media.
- `presentation.js` and `theme.css` provide the game-show slides.
- `assets/curtain-call.svg` is the intro artwork.
- Answer source links and media credits are retained in `round.js`; discarded research and unused media were moved outside the project during cleanup.

Space or **Reveal answer** shows the answer and its media. The baby and oranges
clips have native video and volume controls; press **P** after revealing to
play or pause. Clips do not autoplay, and P cannot play a sealed answer.
Hiding the answer stops and rewinds the clip. Navigating away stops playback.
Photos can be enlarged after reveal. All selected media works offline.

Each question has optional **30s** / **1 min** timer buttons; **T** starts the default or pauses/resumes the current countdown.
Use the existing editor to change or disable it.

Content revision 27 upgrades existing Roses questions once, with a browser
backup under `midnight-quiz-before-bluff-v27`. Edited question content, notes,
timer settings and deleted slots are preserved. The old Roses module remains
available as an archive and migration reference; it is absent from the deck.

Revision 29 moves Steininger to fourth and removes “his” from the original question wording. Saved entries stay attached to their question IDs; custom wording and deleted questions remain intact.

Revision 30 adds the medieval uprising reenactment to the Ivrea question and explains the townspeople-versus-tyrant symbolism on reveal, following the [official carnival description](https://www.storicocarnevaleivrea.it/en/chi-siamo/il-carnevale/battaglia-delle-arance/). Older saves and imports receive the wording update while custom text and deleted questions remain intact.
