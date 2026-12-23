# LAKE, third round (combined picture of 01:38)

1. No reflection can be seen in the ice. Test: draw the raw mirror texture alone as the ice colour. If it is black or empty: faces were turned round by the mirroring and are thrown away (front face must be switched for this drawing), or the frustum test uses the wrong matrix (update the mirror camera's inverse matrix too), or the update function runs before the scene is complete. When the raw picture shows the tree upside down below its foot, mix it in with a strength of 0.6 near the tree and 0.8 far away. Tree, lamps, aurora must be clearly visible in the ice as in style1.png.
2. Ice colour: much darker, almost black-blue (0.006, 0.014, 0.030 linear).
3. Banks: they come too near to the tree and look like flat paper. On the left they may reach x = -9 only, on the right x = +9, at the back -14 and +14. Height 0.4 to 1.4, soft drifts with shadow sides, colour blue-grey in the night (0.10, 0.15, 0.26 linear at the brightest), not white.
4. The snow island under the tree is missing in the combined picture: radius 5.2, 0.35 high, blue-white, warm glow near the lamps.
5. Then the near pines with thick snow on the branches (step 3 of film-lake-2.md).
Then "Lake finished."
