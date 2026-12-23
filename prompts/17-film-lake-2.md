# LAKE: stop reading the library, write film/lake.js NOW, in three small steps, each followed by a picture

Simplifications: no clip plane is needed (almost nothing lies below y = 0). Do not use the library's Reflector. Do it by hand: a second camera with the same projection. Its position is the main camera's with y negated, its view direction mirrored at y = 0 too; easiest: view matrix of the mirror camera = view matrix of the main camera multiplied by a scale of (1, -1, 1); the winding of triangles turns round by this, so during this drawing draw all materials double-sided or turn the front-face setting of the graphics context and restore it. In the ice shader the mirror picture is then read at the pixel's own screen position (x, y of the fragment divided by picture size), nothing else is needed. Turn tone mapping off while drawing into the texture (half float, linear) and restore everything afterwards.

Step 1: ice with mirror and vertical blur, snow island. Write the file, test page, picture.
Step 2: banks. Picture.
Step 3: near pines with snow. Picture.
All other points as in steps/film-lake.md. film/sky.js already exists: load it in your test page as real sky.
