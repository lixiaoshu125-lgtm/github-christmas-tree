# The ring is visible now, but too much: only film/magic.js, edit at once
Seen at 12.25 s: the wall looks like a pale glass with hard vertical edges at its left and right end, and covers the pines.
1. Wall height 0.55 at the start, 0.85 at the end.
2. Its left and right ends (where the cylinder is seen from the side) fade to nothing: multiply by smoothstep(0.05, 0.55, |dot(n, v)|), n the direction from the axis to the point in the plane of the ice, v the direction from the point to the camera, also in the plane of the ice, both of length 1.
3. Colour deeper gold in RW_FS and RN_FS: (1.0, 0.56, 0.16), not pale. Strength of the wall 0.42. The flat ring's factor 0.38 instead of 0.55, its trail narrower: 4 instead of 6.
4. The bright front line itself may be brighter: in RN_FS add a soft band 0.7 wide at the front, strength 0.5, same gold.
node --check. Write "Done." and stop. No pictures. Do not commit.
