# The film "aurora and frozen lake": common rules for all three parts

Look first at tmp/style1.png. The film must look like this picture. It is only an example to look at: it must never be used as a texture or background, everything is built in three.js (global THREE from lib/three.bundle.js, it contains Reflector, EffectComposer, UnrealBloomPass, OutputPass).
The folder film/ contains a working film of the tree (index.html, main.js). Three sessions work at the same time, each ONLY in its own files:
- film/sky.js: sky, stars, aurora, mountains, far forest
- film/lake.js: ice with reflection, snow island, banks, near pines
- film/main.js and film/index.html: tree, gifts, lamps, balls, star, spark, camera, text, putting all together

World: y is up, 1 unit is about 1 metre. Tree at the origin, 6.4 high, star tip at 7.0, foot radius about 3. Ice surface is the plane y = 0 (everywhere the same height). Snow island around the foot: radius 5.2, 0.35 high in the middle, soft irregular edge. Camera stands at z = +15 to 16, height about 2, looks at (0, 3.2, 0) with 38 degrees opening, 16:9; it moves slowly around from about -14 to +14 degrees. So the horizon is at about 60 % of the picture height from the top, and the camera looks towards -z. Lake reaches back to z = -45, banks begin at x = -9 and x = +9 near the front. Far forest at 48 to 60 units, mountains at 90 to 200. Camera far plane 600.

Interface for sky.js and lake.js: each file sets one global object, window.SkyPart or window.LakePart, with
- build(ctx): ctx has THREE, scene, camera, renderer, env (environment texture, may be missing), H = 6.4, rnd (random function with a fixed seed). Adds its things to the scene.
- update(t, k): called before each picture. t = film time 0 to 15. k = how much of the lamps are on, 0 to 1. Everything depends only on t and k, no clock, no randomness at run time.
Own shader materials write linear colours below 1 (bloom begins at 1.0, only lamps and star may be above), fog off. No tone mapping code in them. No NaN: guard pow, sqrt, normalize, division.

Test page: make film/test-sky.html or film/test-lake.html that builds a scene with only your part, the camera above and a dark cone 6.4 high in the place of the tree with some bright warm points on it, tone mapping ACES, exposure 1.05; it sets window.renderAt(t) and then window.READY = true and understands ?t=8&k=1.
Picture: node tools/fast.mjs "t=8&k=1" --page film/test-sky.html --out sky --limit 30   (10 seconds), then look at tmp/sky.png and compare with style1.png.
Work quickly: write the file, one picture, at most four rounds of improvement. Small edits, old text copied exactly. Files up to 400 lines. Never write a big answer without a file. Do not commit. No node_modules, no search in the library beyond checking a name.
