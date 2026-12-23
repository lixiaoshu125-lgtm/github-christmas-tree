# Last repairs of sound/song.mjs

1. NOTES_B has wrong start times. Correct: bar 9 last note D at 29.3125 (not 29.25). Bar 11 last F at 32.3125 (not 32.25). Bar 12: 32.5 F(1), 32.875 E(1), 33.25 E(1), 33.625 E(0.5), 33.8125 E(0.5).
2. Between the long notes (seconds 18, 21, 24, 27, 30) the sound falls 8 dB: the quiet chord under the tune is nearly gone. Make the chord layer of part B 5 dB stronger and keep it even over the whole bar; the tune stays in front. Part B as a whole stays about 4 dB quieter than seconds 6 to 12.
3. Whole notes of the music box ring a little longer (longest decay 1.5 s instead of 0.85) in part B.
Then build the three files, delete sound/_dbg.mjs and sound/_mkdbg.mjs, write "Song finished." and stop. Leave out check-song.mjs, I check it.
