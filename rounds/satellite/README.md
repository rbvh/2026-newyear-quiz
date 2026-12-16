# From above

Five selected views of Earth, in the order of `media/satellite/HOST_NOTES.txt`: Burning Man, the Suez Canal blockage, the Hajj pilgrimage, the Beirut port explosion, and parked aircraft during Covid-19.

`round.js` contains the questions, answers, credits and original file paths. `presentation.js` supplies the intro, image slides and enlarge/zoom viewer. `theme.css` contains this round’s orbital-map background and layout. The illustrated intro globe is an original SVG in `assets/`.

The intro displays “What event is this?” as its main title. The same question appears as a small heading above each picture, with the answer panel appearing only on reveal.

The round occupies the first `BLOCKS` set slot in `../../quiz-data.js`, followed by an Originle guest. It uses `questionDuration: 0`, so no countdown appears. Answer reveals use the normal Space shortcut and reveal button; the picture stays visible alongside the answer.

**Enlarge image** opens a viewer with zoom buttons, wheel zoom and drag to pan. `+` / `-` zoom, `0` fits the full image and Escape closes the viewer. The images use their original aspect ratios and the original local files, including the Hajj crowd photograph. No images are cropped or modified by this round.

The host notes remain the source of truth for image provenance and preparation. Source links, credits and the label-removal notices appear with the relevant answer. Image 04 shows the aftermath of the Beirut port explosion on 5 August 2020, the day after the blast. The four locations listed for image 05 are given without a panel-order claim.

The round runs offline when `index.html` is opened directly. Keep the whole project folder, including `media/satellite/`, together when moving computers.

## Selected replacements

The Hajj crowd photograph is `media/satellite/03-hajj.jpg`; the Beirut aftermath image is `media/satellite/04-beirut.jpg`. Older default Mecca and forest-fire slides in browser saves upgrade to these selected images, answers and credits. Discarded replacement previews and the two former photos were moved outside the project during cleanup.
