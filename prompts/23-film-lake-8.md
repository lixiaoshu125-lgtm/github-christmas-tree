# LAKE: why the near pines are not visible

In buildPines the position of every cluster is worked out from its angle and radius only. The place of the pine itself (px, pz) is never added, so all eight pines stand on top of each other at the origin, INSIDE the Christmas tree (grey-white patch in it). Add px to x and pz to z of the cluster position. The height must also start from the bank height at the place of the pine (bankH at px, pz), not from 0, and the clamp to the ground stays. The snow cushions follow by themselves, because they start from the cluster position.

The small angle of the camera at t = 13 is no reason, do not calculate it again.
After that the island: 15 % smaller, and warm light from the lamps on its snow (at full lamps 0.30, 0.19, 0.10 linear next to the tree, falling to zero at the edge). There is one thin straight line on the ice at the lower right corner of the picture: find it (edge of the ice plane or of the mirror picture) and remove it.
node --check, one picture, "Lake finished."

# Addition 02:06: the pines are beautiful now. Keep their form.
The right ones are outside of the picture at t = 13 (the right edge of the picture lies at x = 10.8 for z = -6). Right big pine: x = 9.8, z = -8, height 4.6. Small ones at the right: x = 11.2, z = -11 and x = 12.6, z = -15. Widen the right snow bank so that all three stand on snow, with a soft bend, not reaching further left than x = 8.
Snow cushions of all pines: 25 % darker and bluer, a third of them a little smaller, so that they do not look like pebbles.
