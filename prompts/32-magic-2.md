# Why the effects can't be seen, and the repair (only film/magic.js)

Everything is built and runs, but nobody can see it. Measured reasons:

1. The size of a point is the size of its whole square, not of its core. With a square of 2 to 9 px and a core of exp(-d*d*150) the bright core is smaller than one pixel. So the squares must be larger: floating lights 9 px (far) to 38 px (near), pine lamps 11 to 18 px, ice sparkles 8 to 16 px, shooting star head 22 px and tail 12 px falling, all at 1080 lines. The bright core you see is then 2 to 6 px, the halo soft around it.
2. Brightness: core about three times as strong as now for floating lights and pine lamps (the core may come close to 1, the halo stays weak, below 0.15). The pine lamps must be clearly seen as small warm lamps on both banks, still weaker than the main tree.
3. Shooting stars never appear: in update shA and shS are plain arrays, so shA.needsUpdate does nothing. The attributes aA and aSz of the geometry must be marked.
4. The ring at 12 to 13.5 s must be clearly seen on the ice as a warm golden wave running outwards, about twice as strong as now, still soft, no white line.
5. Floating lights: the most of them between the height of the ice and the upper third of the tree, left and right of it and behind it, up to 9 units to the side, so that both halves of the picture are filled evenly. Only few in front of the tree.

Edit at once, node --check. Pictures: node tools/fast.mjs "sample=edge0&t=11.9" --page film/index.html --out m13 --limit 45 , with t=12.6 (m124) and "sample=c150000&t=12.8" (m6x). It must be seen at a glance on a small picture that the air is full of golden lights; the tree stays the brightest thing and the numbers stay easy to read. Repair the worst fault, write "Magic finished." and stop. Don't commit.

6. One small edit in film/main.js as well: with the extra cold light the trees of classes 1 to 3 look teal instead of green. For classes 1 to 3 only, the colour of the moon light goes from its blue half way to a neutral, slightly warm white, and the colour of the sky part of the HemisphereLight to a muted green grey. Same brightness. Classes 4 to 6 unchanged. Picture: "sample=c0&t=13" with --out d0 : the tree must be deep fir green.
