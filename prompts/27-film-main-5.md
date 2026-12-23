# MAIN, picture of 02:05: tree, balls, gifts and text are good. Only these small things are left:
1. STAR is white. The face must be gold: about (1.0, 0.74, 0.28), brighter in the middle, darker gold on the shaded facets, halo gold. Lower its strength until no part of it becomes white.
2. LAMPS of the string: gold (1.0, 0.68, 0.25), not white: lower the strength of the core until the colour is seen; the lamps 1.3 times as large.
3. SPARK: points 7 of film-main-4.md if not done yet.
4. The lowest branches at left and right (long flat ones lying on the ice edge) 20 % shorter.
Then node --check, one picture, "Main finished." Nothing else.

# Addition 02:09
5. The tree is lit bright yellow-green. The lights that shine on the tree 30 % weaker at full lamps, needles deep green (base colour less yellow, more blue-green), so that the string and the balls stand out. The string, the balls and the star keep their strength.

# Addition 02:11
6. The star is gold now, but dull like cardboard: it must glow. Its own light 1.7 times (middle 1.0, 0.80, 0.36, edges 0.95, 0.62, 0.18), golden halo as wide as twice the star, soft. Not white.
7. Lamps of the string: still nearly white in the core. Core colour (1.0, 0.74, 0.32), halo (1.0, 0.55, 0.15).

# Addition 02:15 — cause of the pale star
The colours in the star shader are linear light and are converted for the screen afterwards, which makes them pale (0.62 becomes 0.80, 0.18 becomes 0.46). So use linear values: star edges (0.85, 0.30, 0.03), middle (1.0, 0.50, 0.08), strength so that the middle facets reach these values. Halo colour (1.0, 0.42, 0.08), strength 0.30 instead of 0.55, and it must fade to exactly zero before the edge of its square. Same thing for the lamps of the string: core (1.0, 0.55, 0.12), halo (1.0, 0.32, 0.05).
Last line of the file: when window.GitHubData is missing, numbers of a real account are written in there. Replace them by zeros.
Three small edits, one after the other, then "Main finished."
