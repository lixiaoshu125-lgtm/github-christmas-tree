# Addition to film-grow.md: the numbers now belong to an organisation

1. The small text "own repos, 2026" below COMMITS goes away. Instead one line centred below the four groups: the field url of the profile data (for example github.com/Edge0-AI), white, about 2.6 % of the picture height, same shadow as the other letters, there from the first frame. Empty when url is empty. Move the four groups up only as much as needed (at most 2 %), nothing may lie on the gifts and the line stays at least 2 % away from the lower edge.
2. Now there are 5 new repos, so five gifts: about 0.72 wide, 0.58 high, 0.62 deep, a little different, colours red, gold, red, gold, red, all five seen from the camera at second 13, side by side in a flat bow in front of the tree, none hidden by another or by branches. Gift j lands exactly when the number becomes j. In general: as many gifts as new repos, at most 7.
3. The numbers are smaller than before (470, 14,611, 5, 1,191). The amount of ornaments does not depend on the size of the number, only on the progress p: at p = 1 the tree is always full (all lamps, 40 stars, 55 balls).
js/data.js is changed by somebody else, do not touch it.

# Correction 03:13
- The 40 point lights of the star ornaments: remove them all, they make the picture slow and light the tree differently. Give the star material a little emissive gold instead (linear 0.35, 0.18, 0.03).
- Centre of the bow of gifts: angle +0.24 (this is where the camera stands at second 13), not 0.

# Pictures of 03:15 (t = 1.5, 7, 13): the growing works, very good! Faults left:
1. WHITE BLOB at the spark (10 % of the height, forbidden): the shine points of many lamps lie on top of each other and add up. Lamps get NO shine point at all (being 2 times as bright for 0.3 s is enough). Only balls, stars and gifts have one, strength 0.35, never white. The spark itself stays as small as it was in the first film: core 1 %, halo 6 % of the height. The tail must not become brighter than before either.
2. The flight path from 0 to 0.8 s is too straight and the points of the tail stand far apart: a curve like in the first film, tail points closer (time step 0.012 s while it flies fast).
3. Point lights: intensity uses lit - f, so the upper lights stay dark even at p = 1. Use lit * 1.35 - f, so that at p = 1 every light is fully on, as it was in the first film at second 13.
4. The number in a group with a fixed width stands left: centre it (3 must stand above the middle of NEW REPOS).
5. index.html: line with the url instead of "own repos, 2026", as written above.
Then pictures at 0.4, 1.5, 7, 13.
