# The page on a phone held upright (only film/index.html)
Tested as an iPhone 13 (390 x 664 points). Problems: the page has no viewport line, and the four numbers at the bottom touch each other ("COMMITSSTARS"). Change only film/index.html:
1. In the head add the usual meta viewport line: device width, initial scale 1, viewport-fit cover.
2. Only for html.portrait (this class is already set by start.js when the window is higher than wide): #line becomes a grid with two columns and two rows, commits and stars above, new repos and followers below, columns of equal width, every group centred in its column, padding 0 6vw. It stands at the bottom: top auto, bottom 13vw, height auto, row gap 3.4vw. Numbers 8vw, words 3.1vw with letter spacing 0.08em, never broken into two lines (white-space nowrap), margin above the words 1vw. #url: top auto, bottom 4.4vw, size 3.8vw. #shade: height 62vw. The hint "Growing your tree": 5vw. #again: size 3.9vw, top 3vw, right 4vw, and a touch area of at least 40 px height by padding, without moving the letters.
3. The numbers have an inline width from the script; inside html.portrait they must still stay centred over their word.
4. After the line that loads start.js add a line that loads sound.js.
5. On touch the input #gname must be at least 16 px so that the phone does not zoom in: use max(16px, ...) around its present size.
Landscape windows stay exactly as they are.
