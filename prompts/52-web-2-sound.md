# Music for the page: one new file film/sound.js
The page gets quiet music. The file sound/jingle.mp3 (67 seconds) will lie next to the page in the folder sound, you do not make it. Write film/sound.js, a plain script like film/start.js (function in brackets, "use strict", no modules), about 100 lines. It must also work when the page is opened by double click.

It sets window.TreeSound with three functions:
- arm(): is called inside the click on the button "Grow my tree". Browsers allow sound only from a click, and the film starts a moment later. So arm makes the audio element if it is not there (preload auto, loop true, volume 0.5), plays it muted and pauses it again as soon as the play promise is fulfilled, unless start was called in the meantime. Then a later start is allowed. Every rejected promise is caught quietly.
- start(): is called when the film begins. Shows the switch. If the visitor has not switched the music off: unmute, currentTime 0, play. If the browser refuses the play (somebody opened a link with a user name directly, without a click), the switch simply shows "off".
- stop(): pauses and hides the switch.

The switch: one small button with the id "snd", made by the script together with its own style element, fixed in the top left corner (top 2vh, left 3vw, at least 40 by 40 px to touch, but looking small and quiet: no box, no background, colour white with 80 % opacity, the same soft dark shadow as the link #again in film/index.html). It shows a drawn speaker as inline SVG, 1.4 em wide, font size max(2.6vh, 18px): with two sound waves when music plays, with a small cross when it is off. No words, but aria-label and title "Music off" or "Music on", saying what a click does, and aria-pressed. A visible outline only for the keyboard (focus-visible).
A click on it switches on or off: on plays from where it is, off pauses. The choice is kept in localStorage under "tree-music" ("on" or "off"), inside try and catch, and is respected the next time.
When the tab is hidden (visibilitychange) the music pauses; when the tab is visible again it goes on, but only if it was playing before.
The picture on the switch always follows what really happens: listen to the play and pause events of the audio element (the muted arming does not count as playing).
