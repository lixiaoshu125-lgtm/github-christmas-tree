# A longer version of the same song: 80 seconds
Change only sound/song.mjs. Read it once. Edit at once, no long planning. Everything that exists stays: without a second argument song.mjs writes exactly the same three files as today, byte for byte. New: "node sound/song.mjs FOLDER long" writes only song80.wav, 80.0 s, same instruments, same level part, peak -3 dB. No random call of the first 15 s may move: seconds 0 to 15 are the same music as today (same notes, same bells, same balance).

From 16.0 s on, bars of 1.5 s, a quarter 0.375 s, same sound as part B today (music box tune, one soft chord per bar, one bass note per bar, at most these three layers, no sleigh bells, no other effects), same loudness as part B today. low G 67, low A 69, low B 71, C 72, D 74, E 76, F 77, G 79.
VERSE (8 bars, exactly the first 8 bars of NOTES_B and their chords): lowG E D C | lowG(4) | lowG E D C | lowA(4) | lowA F E D | lowB(4) | G G F D | E(4). Chords C C C F F G G7 C.
CHORUS (8 bars): E E E(2) | E E E(2) | E G C(1.5) D(0.5) | E(4) | F F F(1.5) F(0.5) | F E E E(0.5) E(0.5) | G G F D | C(4). Chords C C C C F C G7 C.
Order: verse at 16.0, chorus at 28.0, verse at 40.0, chorus at 52.0, chorus at 64.0. The last C is at 74.5 with a full soft chord, rings out slowly and reaches silence at 80.0, not cut off, not falling silent before 78.
In the chorus at 64.0 the tune gets a very soft second voice one octave higher (a quarter as strong). Nothing else changes.
Take care: the decay values and the G7 bass, as repaired before. Every length that depends on the song length must know the 80 s.

Run both ways, compare the three old files with tmp/song38.wav, song15.wav and song_sleigh.wav (write the new ones into a folder tmp/song_test, do not overwrite), and write song80.wav to tmp/. Then write "Long song finished." and stop. Do not commit.
