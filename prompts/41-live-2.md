# The wait got longer, not shorter (film/main.js, only function boot and what belongs to it)

Measured: shaders 3.6 s, and after that still 14 s for the first picture. Cause: compileAsync was called while the renderer draws to the screen, but the film draws into the buffer of the composer, and the ice into its own buffer. Tone mapping and output colour space differ there, so three.js builds every shader a second time, blocking.

1. Before compileAsync set the render target of the renderer to a buffer of the composer (the one the RenderPass writes to), and put it back to null after the promise is done. If the ice uses a render target with other settings, do the same a second time with that target and its camera, both promises together.
2. renderAt(13) is not needed as a first picture when chooseQ draws at 13 s anyway: measure first, then draw 0 s once.
3. During measuring start with q = 0.72, go up or down from there, so that the slow full size is not drawn four times on a slow computer.
The stills with t stay as they are. node --check, then "Live finished." and stop.
