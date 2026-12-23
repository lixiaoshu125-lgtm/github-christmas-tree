# Light mood of the whole film (for all three parts, as important as aurora and reflection)

The picture looks like a cloudy day now. It is a deep night: the warm light of the tree is the brightest thing in the picture, everything else is dark and blue.
- main.js: moon and sky light at half of now. Lamps and their warm lights as now or a little stronger, colour (1.0, 0.70, 0.28). Warm light falls on the snow island around the gifts (a warm point light 1.5 above the snow, soft, reach 7).
- lake.js: ice nearly black (a dark mirror, own colour at most 0.02), much darker than snow. Snow of banks and island in the night: at most 0.10, 0.15, 0.28 linear, with warm light added only near the tree (use k). Island: only a hand's breadth wider than the ring of gifts (radius 4.0), never under the text.
- sky.js: sky, mountains, far forest at half of the present brightness; far forest nearly a dark silhouette with a little blue snow.
Order: first full tree + darkness, reflection in the ice, aurora rays. Mountains and near pines after that, simple is enough.
