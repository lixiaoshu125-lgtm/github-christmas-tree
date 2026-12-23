# The long version becomes 67.0 seconds (only sound/song.mjs, only the "long" part)
Keep everything that works. "node sound/song.mjs FOLDER long" now writes song67.wav, exactly 67.0 s, instead of song80.wav.
- 0 to 28.0: exactly the music as it is now (part A, then the verse, 8 bars from 16.0).
- 28.0 to 52.0: the full chorus, 16 bars of 1.5 s:
 1 E E E(2) | 2 E E E(2) | 3 E G C(1.5) D(0.5) | 4 E(4) | 5 F F F(1.5) F(0.5) | 6 F E E E(0.5) E(0.5) | 7 E D D E | 8 D(2) G(2)
 9 E E E(2) | 10 E E E(2) | 11 E G C(1.5) D(0.5) | 12 E(4) | 13 F F F(1.5) F(0.5) | 14 F E E E(0.5) E(0.5) | 15 G G F D | 16 C(4)
 chords: C C C C F C G G7, C C C C F C G7 C
- 52.0 to 64.0: bars 9 to 16 once more, with the soft second voice one octave higher (a quarter as strong). The last C is at 62.5 with a full soft chord, rings out slowly and reaches silence at exactly 67.0, not before 66.
C 72, D 74, E 76, F 77, G 79. No jump at 28.0 and 52.0. The level part must work as now.
Run it, write song67.wav to tmp/. Write "Long song finished." and stop. Do not commit.
