# The ice must know the size of the picture it is drawn into (only film/lake.js)
update sets uRes of the ice from the size of the canvas. Add LakePart.drawSize(w, h): the size is remembered and used by update instead of the canvas size, and also set at once in iceMat.uniforms.uRes when the ice exists; drawSize(0, 0) goes back to the canvas size. Nothing else changes.
