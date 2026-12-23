# Floating lights and pine lamps (only film/magic.js, only the parts "1. floating golden lights" and "2. small lamps on the pines" in build, and FL_VS / FL_FS if needed)
Read only film/magic.js. Someone else edits the ring and class 6 in the same file: re-read the lines before each edit, one place at a time. Edit at once, no long planning. The camera at 13 s stands at about x 0, y 2, z 16.3 (angle within 0.25 rad) and looks at the tree in the origin; the ice is y 0; the picture is about 26 units wide at the tree.

1. Replace the placing of the floating lights by three groups. Class 5 has 180 in all, class 6 has 360.
 - far, 45 %: x -20 to 20, z -4 to -18, start height 0.2 to 6 (more low, fewer high), as small as now
 - middle, 45 %: x from 3.5 to 10 left and right alike, z -3 to 8, start height 0.1 to 5
 - foreground, 14 lights in class 5 and 22 in class 6: distance 4 to 7 units in front of the camera, only at the left and right side of the picture (x so that they stand in the outer 28 % on each side), height 1.2 to 4.5; square 130 to 200 px, no core at all, only a soft golden disc, brightness 0.22 in the middle. Use one more attribute for it.
 All rise slowly and drift as today.
2. Pine lamps: they wind around the tree. For lamp j of m: height evenly from bottom to tip, angle goes on by 2.4 per lamp, but use only the half towards the camera: sideways = radius at this height times sin(angle), towards the camera = radius times |cos(angle)| plus 0.25. So left and right side carry the same number and all are seen. Radius = outline of the pine at that height. 30 lamps on each of the two big pines, 16 on the small ones. Size and brightness as now.

node --check. One picture: node tools/fast.mjs "sample=edge0&t=13" --page film/index.html --out m13 --limit 45. Write "Done." and stop. Do not commit.
