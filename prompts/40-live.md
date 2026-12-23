# The live page must run well on a laptop without a graphics card

Only film/main.js and film/index.html, only the way without the address value t. With t (stills, rendering of the film) nothing changes at all: full size, no hint, no adaptation. Make the edits at once, one after the other, without long planning.

1. Loading hint. index.html: one line in the middle, "Growing your tree", about 3.2 % of the window height, warm gold, on the dark page, with three dots that light up in turn by a CSS animation of opacity only (it must go on moving while the program works). It is there from the first moment, also while GitHub is asked, and disappears with a 0.3 s fade when the film starts. With t in the address it is never visible. The numbers and the dark band under them are hidden while the hint is there. The heavy building starts only after the hint has really been painted: wait for two animation frames first.

2. Inner size. A factor q for the drawing size: the canvas keeps filling the window by CSS (width 100 %, height 100 %), but renderer, composer and the value uH use window size times q, rounded. q = 1 with t.

3. Finding q before the start. After the pictures at 13 s and 0 s, measure: draw the picture at 13 s four times and read back one pixel after each, so that the time is real; take the median of the last three. Choose q from 1, 0.85, 0.72, 0.6, 0.5: the largest one whose measured time is below 34 ms. Go down step by step, measure each, at most 1.5 s altogether; when time is up take the next smaller one.

4. While it plays: average of the last 12 frame distances. Above 41 ms: one step smaller, then wait 1 s before judging again. Never bigger again. Below 0.5 there is one more step: the mirror picture of the ice is drawn only every second frame. Set the size only when q changes, never each frame.

5. The clock is the real clock as now: a slow computer skips pictures, the 15 s stay 15 s, numbers and ornaments always follow the time.

6. The wait. Print with console.info how long these take: data from GitHub, building, first picture. Find the longest and shorten it if that is possible without changing the picture: for example build the shaders without blocking (compileAsync of the renderer, for the scene and camera, before the first picture), do not build anything twice, do not draw a first picture that is not needed. If the picture would change, leave it.

7. For checking: window._live = { q, frames, ms } kept up to date.

node --check film/main.js. Then "Live finished." and stop. No pictures needed, someone else measures.
