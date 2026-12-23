# MAIN: two faults in the mirror picture, two small edits in renderAt, nothing else

1. ORDER. lake.update draws the mirror picture, but it is called before the lamps, balls, gifts, spark and star of this moment are set. So the mirror shows the moment before, and in the first picture that is drawn nothing is lit in the ice. Move the call of lake.update to the end, directly before the composer renders, after everything else is set.
2. SIZE OF POINTS. The mirror picture is always 576 high, but the points (lamps, spark, tail) are sized for the height of the window. At 1080 they are nearly twice too thick in the ice. So directly before lake.update set uH of all materials in U to 576, and directly after it back to the height of the window.
Then node --check, a picture at t = 5 and one at t = 13. "Main finished."
