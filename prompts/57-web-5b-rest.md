# Two faults in film/rest.js (only this file)
1. bloom.setSize takes two numbers, width and height, not vectors: today it gets NaN. Give it mw and mh.
2. The strips lose each other: three.js throws the multisampled colours away after every resolve. The resolve itself respects the scissor. So in step(): set the scissor of S to the strip and scissorTest true first, then setRenderTarget(S), then clear colour, depth and stencil inside the strip, every time and not only at the first strip, then render.
3. Add R.size: an object with width and height of S (sw, sh), set in build.
