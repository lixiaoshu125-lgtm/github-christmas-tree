# SKY, last edit: why the mountains still look like grey lumps
Three causes, all in the mountain part, three small edits. Nothing else changes.
1. Direction of the moon light in MNT_FS is (-0.66, 0.62, 0.42): the side we see of the left mountain is turned away from it. New direction (0.45, 0.55, 0.70), normalized. Shadow part of the light 0.10 instead of 0.20, so that light and shadow sides differ clearly.
2. The snow colours of the three ranges are too dark. New, linear: far (0.16, 0.22, 0.36), middle (0.22, 0.30, 0.48), near (0.28, 0.38, 0.60). Rock near (0.018, 0.026, 0.045), the others the same.
3. bakeSnow: snow lies already on slopes with flat from 0.45 (full at 0.80), not only from 0.70 (full at 0.97); add noise to this border (plus or minus 0.12, small patches), so that dark rock shows in streaks between the snow.
The mountains stay darker than the tree. node --check, one picture, "Sky finished."
