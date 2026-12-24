# The tree is there at once: a picture until the real one is ready (only film/index.html)
Two pictures will lie next to the page: poster.webp (2400 x 1000, the tree's middle at 72 % of its width) and poster-tall.webp (780 x 1688, the tree in the middle).
1. As the first thing in the body, before the canvas, a div with the id poster, position fixed, inset 0, overflow hidden, pointer-events none, visible only with html.ask (display none otherwise). In it one div as background layer.
 Wide windows: the layer shows poster.webp, its height is the whole visible height (100vh, then 100dvh), its width 2.4 times this height, its left edge at 72vw minus 0.72 times its own width: so the tree stands exactly where the real one will be, in every window. 
 html.portrait: the layer shows poster-tall.webp, as wide as the window, height auto after its proportion (100vw times 1688 / 780), in the vertical middle.
2. The canvas already fades in over 1.1 s with html.ask.ready; the picture stays below it. Take care that the canvas and #start lie above it.
3. Only the picture that is needed may be loaded. The portrait class is set by start.js, which comes later in the page, so set the class portrait already in the small script that sets the class ask... but the poster div is above that script: move this small script to the very beginning of the body, before the poster, and let it add " portrait" when innerHeight > innerWidth.
4. Add in the head: link rel="icon" href="data:," so the browser does not ask for a missing file, and link rel="preload" is not needed.
