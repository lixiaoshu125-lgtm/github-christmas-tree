# Three small repairs, edit at once
1. film/main.js: setViewOffset also sets the camera's aspect to fullWidth/fullHeight. With 100, 100 the aspect becomes 1 and the tree is stretched sideways. Use the real window: w = innerWidth, h = innerHeight, setViewOffset(w, h, -0.22 * w, 0, w, h). One line.
2. film/index.html: the field sticks out on an upright window. #gname and #ggo get box-sizing: border-box, and in portrait both are exactly as wide as the row.
3. README-release.md: the sentence "A link works better than a name." is not true, take it out.
node --check film/main.js. No pictures. Write "Done." and stop. Do not commit.
