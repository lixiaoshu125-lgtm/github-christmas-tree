# The background parts can be built a second time (only film/sky.js, film/lake.js, film/magic.js)
Soon the page builds a new tree without loading again: main.js empties the scene and calls build(ctx) of the three parts a second time. Today their lists would grow and old things stay.
1. sky.js: build begins with empty MATS and CURT. 2. lake.js: build begins with empty banks and pineMeshes, and disposes the old mirror target if there is one. 3. magic.js: build begins with all its material and point variables null and removes window._magicWall and window._magicStars, also when the class is below 5.
4. lake.js: LakePart.setMirror(w, h) resizes the mirror target if the size is different (T.WebGLRenderTarget has setSize); the wish is remembered when it comes before build. LakePart.mirrorHeight() gives the present height. Without a wish it stays 1024 x 576.
5. magic.js throws the shooting stars away in the mirror by testing uH near 576 in SH_FS. With other mirror sizes this fails: MagicPart gets inMirror(on), which makes the shooting stars points object invisible while on is true. The test in the shader stays.
The random numbers and the pictures stay exactly the same.
