# FILM version 2: the tree grows together with the numbers

The user likes background, camera, form of the tree, lamps, balls, star and letters. All that stays. What is missing: one must SEE that the tree becomes richer while the numbers count up. Work in film/main.js and film/index.html only. Make small edits, one after the other, node --check after each. Never one big patch.

## A. One single progress p(t) for everything
p = 0 until t = 0.8; then straight lines through these points: 0.8 s -> 0, 4 s -> 0.20, 7 s -> 0.50, 10 s -> 0.80, 12 s -> 1; after that 1. Write it once as a function, and its inverse (time for a given p). Numbers, lamps, stars, balls, gifts, spark, light on the tree and the value k given to sky and lake ALL use this p and nothing else. Remove the old start times (2.4 + ..., 2.9 + ..., 3.6 + ..., 5.4 + ...) and the old formulas with t - 2.8 and so on.

## B. Numbers
The four groups are in the picture from the very first frame, no fade in, value 0; dark gradient behind them as well. At each moment: floor(real value * p), with thousands separators; at p = 1 the exact value. Digits of equal width (font-variant-numeric: tabular-nums) and each group with a fixed width, wide enough for its final value and centred at the place where it stands today, so that nothing moves sideways while counting.

## C. Every number has its own kind of ornament. Same p.
1. COMMITS = the string of lamps. Lamp number i of N on the string (order along the string, from the foot to the tip) goes on when p reaches (i + 1) / N. The small scattered lamps go on together with the part of the string that is at their height.
2. STARS = 40 golden star ornaments, new. Five-pointed, with thickness (starGeo exists), size like the balls (radius 0.15 at the bottom to 0.10 at the top), polished gold with the environment map and a little own light so that they are seen at once, on the outer needles, turned outwards, spread evenly over the height and around the tree, not touching a ball. Star i of 40, sorted by height from bottom to top, appears when p reaches (i + 1) / 40.
3. FOLLOWERS = the 55 balls, sorted by height, ball i appears when p reaches (i + 1) / 55.
4. NEW REPOS = gifts. As many gifts as new repos (at most 7; 0 means none). For three: three BIG gifts (about 0.95 wide, 0.75 high, 0.85 deep, a little different from each other), red, gold, red, with wide ribbon and a big bow, standing on the snow in front of the tree, well apart, none hidden by branches, seen from the camera at second 13 (left, middle right, right; not behind the text). Remove the present seven small ones. A gift lands exactly when the number jumps: gift j when floor(3 * p) becomes j. It falls from 1.3 above during the last 0.35 s before that, lands with a small squash (10 %) and is at rest 0.25 s later.

Every ornament appears one after the other: from size 0 to 1.25 in 0.18 s, back to 1.0 in 0.17 s. At this moment it shines for 0.4 s: a small soft golden point of light at its place (one Points object for all), 2.5 % of the picture height at most. A lamp is 2 times as bright for 0.3 s when it goes on.
The light on the needles (the point lights, warm, gift) rises with p, from the bottom to the top.

## D. The golden spark
0 to 0.8 s: flies in from the upper right in a curve to the foot of the string of lamps (same look and size as now). From 0.8 s it runs along the string: its place is the point of the string at p, 0.25 further out. So the ornaments grow where it passes. From 11.6 to 12.0 s it leaves the string and rises to the place of the big star; there it goes out.

## E. Second 12.0
Exactly here: numbers full, third gift lands, last lamp and ball, and the big star on the tip lights up (size 0 to full from 11.85 to 12.15 s, full light at 12.1 s). Gold dust bursts out of the star: 180 small golden points, fly outwards up to 2.2 units, sink slowly, fade until 14.3 s, each at most 0.7 % of the picture height. Never a white flash.
12 to 15 s: all calm, lamps twinkle softly.

## Check
Pictures at t = 0, 1.5, 4, 7, 10, 12.2, 13 with node tools/fast.mjs "user=torvalds&t=4" --page film/index.html --out grow4 --limit 25 (saves tmp/grow4.png). At 1.5 bare tree, 4 a fifth, 7 half, 10 four fifths, 12 full. All values computed from t only, every frame alone gives the same picture. Then "Grow finished."
