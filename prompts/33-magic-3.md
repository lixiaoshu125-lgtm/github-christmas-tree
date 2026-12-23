# Still too faint: exact values (only film/magic.js)

Seen in the pictures at 960x540: the floating lights are tiny white dots, nobody notices them; the ring is one thin line, because the camera is only 2 units above the ice and looks along it. Change these numbers at once:

1. Floating lights: size of the square by distance from the camera: 16 px at 26 units, 42 px at 16 units, 80 px at 7 units (1080 lines). Core falloff 45 instead of 150, core strength 1.3; halo falloff 9, strength 0.16. Colour clearly golden, not white: core (1.0, 0.74, 0.32), halo (1.0, 0.56, 0.16). Count 170 in class 5, 280 in class 6.
2. Pine lamps: squares 22 to 30 px, core falloff 45, strength 1.0, halo falloff 9, strength 0.14, same golden colours. 24 to 34 lamps on each of the two near pines, all of them on the side towards the camera or at the outline, slightly in front of the branches and the snow, so that they aren't hidden. The three pines on the left and the ones on the right must look like small lit Christmas trees.
3. Ring: soft front 1.8 wide instead of 0.5, trail 6 behind it, three times as strong as now, fine sparkles inside. It must be seen as a broad golden shine running over the ice towards the viewer and to both sides, below the tree and left and right of it. Its light may reach 70 % of the picture height downwards and fades out below, so the numbers stay readable. The ice sparkles: squares 26 to 40 px, falloff 45.
4. Shooting stars: head 60 px with falloff 60, tail three times as long as now and thicker, warm white.

Then point 6 of steps/magic-2.md (green instead of teal in classes 1 to 3), if not done.

node --check, pictures: "sample=edge0&t=11.9" (m13), "sample=edge0&t=12.6" (m124), "sample=c150000&t=12.8" (m6x), "sample=c0&t=13" (d0). Write "Magic finished." and stop. Don't commit.
