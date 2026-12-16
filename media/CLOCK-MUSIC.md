# Clock recording

The quiz looks for `media/countdown-clock.mp3` as its default clock recording. This file is not bundled. You can also select your recording under **Edit quiz → Clock music**; that choice is stored in this browser and takes precedence over the default path.

Use a recording at least 30 seconds long, with the cue starting immediately at the beginning of the file. Playback starts at 30 seconds remaining and finishes the whole recording, including its closing note or reverb after the clock reaches zero. Pause, mute, reset, and navigation can still stop it immediately. There are no added warning beeps or finishing bell.

The blue-and-yellow clock face is drawn locally in SVG. It makes a complete revolution over a one-minute question, with a digital time-remaining readout below it. The show recording needs to be supplied separately; the project does not download or bundle it.
