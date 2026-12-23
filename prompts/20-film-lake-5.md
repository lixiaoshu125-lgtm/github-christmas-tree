# LAKE: cause of the missing reflection found

The mirror camera's matrix is scale * camera * scale. This gives a normal picture without turned faces, but it is upside down compared to what the ice needs. So the ice shader reads the wrong place of the texture. Read the mirror texture at the same x, but at ONE MINUS y of the screen position (the shifts for the blur the same way). Nothing else is wrong there. The turning of all materials to double-sided is not needed with this camera: remove it.
Then: near parts of the reflection sharp, further from the foot more blurred and lengthened downwards. Strength 0.65. Ice own colour nearly black.
Picture at t=13 with film/index.html (`--page film/index.html --out lake`, "user=torvalds&t=13"), the tree must stand upside down in the ice below the island.
