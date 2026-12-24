# Slow computers draw less, good ones keep today's picture (only film/main.js)
Replace chooseQ, stepDown and the variables QSTEPS, QI by levels. All edits in film/main.js, at once.
1. A table LEVELS, best first, each with name, q, samples, bloom, mirror size, every:
 full: 1, 4, on, 1024x576, 1. light85: 0.85, 4, on, 640x360, 2. light72: 0.72, 4, on, 640x360, 2. light60: 0.6, 4, on, 640x360, 2. small: 0.6, 2, on, 640x360, 2. soft: 0.4, 0, off, 320x180, 4.
 setLevel(name) sets Q, MIRROR_EVERY, SAMPLES, the samples of both composer render targets (dispose them only when the number changes), window._bloom.enabled, and calls window.LakePart.setMirror(w, h) if this function exists (another session adds it now).
 The mirror counter must work for any number: draw the mirror when frameNo % MIRROR_EVERY is 0. After setLevel the next frame must draw the mirror.
2. chooseLevel(): FULL: full, with Q = devicePixelRatio, no measuring. When the name of the graphics card (extension WEBGL_debug_renderer_info, UNMASKED_RENDERER_WEBGL, else gl.RENDERER) matches SwiftShader, Basic Render, llvmpipe or Software: soft, no measuring. Otherwise measure with a function that draws at 13 s three times, each time waiting with readPixels as measure13 does, and gives the smaller of the last two. full is taken under 11 ms. If not: light85, light72, light60, the first one under 13 ms; otherwise small. If more than 700 ms are over, take small at once. Remember the chosen level in a variable CHOSEN; when it is already set, chooseLevel only calls setLevel again and measures nothing.
3. After the choice, before the film starts, draw once at 6 s and once at 13 s, so nothing is made for the first time during the film.
4. During the film the size never changes. When 12 frames take more than 41 ms on average, only MIRROR_EVERY goes up by one, at most to 4, then judge again after 1 s.
5. window._live gets the field level.
STILL uses none of this and stays as it is.
