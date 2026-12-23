# The ring at 12 s and class 6 (film/magic.js: only ring and shooting stars; film/sky.js: only class 6)
Read only film/magic.js and the aurora part of film/sky.js. Someone else edits the floating lights and pine lamps in the same file: re-read the lines before each edit, one place at a time. Edit at once, no long planning.

1. The ring is flat on the ice and seen from the side, so it is one thin line. Add a wall of light on the ring: an open cylinder without lids (radius 1, height 1, scaled each frame to the ring's radius uR and to a height of 0.9 at the start growing to 1.6 at the end), additive, both sides visible, golden (1.0, 0.70, 0.30): strongest at the bottom, fading to nothing at the top with a power of 2, small vertical streaks by noise, strength about 0.55 at the bottom, never white. It uses the same uA as the ring. Where it comes nearer than 7 units to the camera it fades to nothing; over the numbers (lower 22 % of the picture) too. Behind the front the flat ring keeps a pale golden veil 6 wide, twice as strong as now. The mirror in the ice comes by itself.
2. Shooting stars of class 6: tail three times as long as now, brightness 1.5 times.
3. Class 6 only, film/sky.js: one more curtain of aurora that hangs lower, down to just above the far wood, at 45 % of the strength of the main one, slowly moving. Classes 1 to 5 stay exactly as they are.

node --check both. Two pictures: node tools/fast.mjs "sample=edge0&t=12.5" --page film/index.html --out m124 --limit 45 , and "sample=c150000&t=12.9" --out m6x. Write "Done." and stop. Do not commit.
