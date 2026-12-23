# The start page works. Four repairs, edit at once
1. The picture behind is stretched sideways: setViewOffset(100,100,14,0,56,100) shows only 56 % of the width. Use the full width and only shift: setViewOffset(100, 100, -22, 0, 100, 100). Then the tree keeps its shape and stands at 72 %. Check that the mirror in the ice still lies under the tree.
2. Someone may press Enter before the scripts are loaded; then the browser itself sends the form, the address becomes ?gname=... and nothing happens. Load js/data.js and start.js before lib/three.bundle.js, and take the attribute name="gname" away from the field.
3. The dark gradient: only the left 45 % of the picture; the tree itself must shine at full strength. The title goes in one line: width of the block 60vw, title size at most 6.6vh.
4. The link "Grow another tree" must be seen after the film: check that it appears at 15 s in ?sample=edge0 .
node --check. Picture: node tools/shot.mjs "" --page film/index.html --out st1 --wait 7000 --limit 45. Look at it. Write "Start page finished." and stop. Do not commit.
