# SKY, last round. Why the aurora is a V: the base height in the curtain shader is a formula with abs(X - 0.5): lowest in the middle, rising straight to both sides.

Only change that base height. Do not look for anything else in other files (the white shapes in the foreground belong to the lake part, they are being changed there).

New base height of the lower edge: a smooth curve through these points. First number: x = vUv.x of the sheet (not the stretched X). Second number: height e, the same unit as now (0 to 1 over the sheet). Between two points blend with smoothstep, so that there is no corner anywhere:
0.00 -> 0.80
0.385 -> 0.62
0.517 -> 0.40
0.593 -> 0.36
0.67 -> 0.37
0.80 -> 0.58
1.00 -> 0.72
(x grows towards the LEFT of the picture. At t = 13 the picture shows x from 0.80 at the left edge to 0.385 at the right edge.)
Keep the small folds on top, amplitude as it is. Second sheet: the same curve, 0.07 higher.
Weak spot behind the tree: centre at x = 0.593 instead of 0.5, reduce by 35 % only.
Brightness of both sheets 1.5 times now.
Mountains: right now only the left one is seen at t = 13. Give the right side of the picture (world x from +70 to +200) a mountain as high as two thirds of the left one.
Then node --check, one picture, "Sky finished."
