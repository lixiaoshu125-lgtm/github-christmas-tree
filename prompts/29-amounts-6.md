# Six classes of ornaments, decided by the total number of stars. Replaces steps/amounts-5.md

Only film/main.js (and film/lake.js if "glow" needs it). Someone else is editing the start code at the end of film/main.js (function boot, loading, inner size): do not touch that part, read the lines again before each edit. Small edits at once, no long planning. The tree, its size, the big star, sky, ice, camera stay the same for everybody. The numbers in the picture are always the real numbers.

Class 5 with commits 470, stars 14,611, followers 1,191 must be exactly today's picture: every factor is 1 there, no random call added or left out before it.

## One table near the top of build(), the shares used until now go away
| class | stars | turns | star ornaments | balls | scattered lamps | lamp distance factor | glow | point light strength | point light reach |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 to 9 | 2 | 3 | 5 | 4 | 2.0 | 0.18 | 0.40 | 1.7 |
| 2 | 10 to 99 | 3 | 8 | 12 | 15 | 1.65 | 0.34 | 0.52 | 1.95 |
| 3 | 100 to 999 | 4 | 15 | 22 | 35 | 1.4 | 0.52 | 0.65 | 2.25 |
| 4 | 1,000 to 9,999 | 5 | 26 | 37 | 60 | 1.2 | 0.74 | 0.82 | 2.55 |
| 5 | 10,000 to 99,999 | 6 | 40 | 55 | 92 | 1 | 1 | 1 | 2.9 |
| 6 | 100,000 and more | 8 | 60 | 80 | 150 | 0.92 | 1.25 | 1.1 | 2.9 |

Fine tuning inside a class: scattered lamps and lamp distance follow commits, balls follow followers. factor = 1 + 0.10 * clamp(log10((1 + value) / (1 + usual)), -1, 1); usual commits per class 5, 60, 150, 300, 470, 2000, usual followers 3, 20, 80, 400, 1191, 20000. More commits: more scattered lamps, smaller distance. Gifts stay as they are. The lamp storage must hold everything of class 6.

The class number 1 to 6 is needed before the sky, the lake and the effects are built: work it out in one small function classOf(stars) and put it as cls into the object ctx in boot (one word more in that line, the only thing you may change there).

## Glow
glow multiplies: strength of the lights warm and gift, the pool light if used, the extra brightness of branches near lamps (the part above 1.00 in w3), and the warm light that lake or island get by themselves (see in film/lake.js how k is used; the aurora and the cold light must not become weaker). So class 1 is a calm deep green tree with a small warm glow only beside its lamps, and each class is one clear step more golden, also in its mirror picture. Never black: the moon light, which gets weaker with the warm light today, is tied to progress times glow (at most 1), and with small glow the tree gets a little more cold light from the front, so that every branch and the tip can be read at every second.

## Few ornaments (classes 1 to 3)
Of the balls and star ornaments at least three of four are on the side the camera sees at 13 s, spread evenly from the lower third to the tip, left, middle and right, not in one line, not at the very edge, not on each other. Class 1: all three stars and at least four of five balls are clearly visible. From class 4 on places as today.

## Class 6 is clearly richer than class 5
Ornaments spread over all sides without heaps: smaller by 8 %, at least 1.6 ball widths apart. Halo and rays of the big star 1.4 times as large and 1.25 times as strong. (Floating grains and other background effects are made by someone else in film/magic.js, not by you.) Not too bright: no white areas except the lamp cores.

## Test numbers in film/js/data.js
c0 (commits 3, new repos 1, stars 0, followers 1), c30 (60, 2, 30, 18), c300 (150, 2, 300, 80), c3000 (300, 3, 3000, 400), edge0 exists, c150000 (2400, 7, 150000, 21000).

node --check, then pictures: node tools/fast.mjs "sample=c0&t=13" --page film/index.html --out d0 --limit 45 , the same for c30 (d1), c300 (d2), c3000 (d3), edge0 (d4), c150000 (d5). Judge them small, as on a phone: does each differ at once from its neighbour? Repair the worst, then write "Classes finished." and stop. Don't commit.
