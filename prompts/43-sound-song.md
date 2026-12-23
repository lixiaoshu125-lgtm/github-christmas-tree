# One song of 38 seconds: sound/song.mjs

New file sound/song.mjs, started as a copy of sound/jingle.mjs (don't change jingle.mjs). Plain node, no packages, fixed seed. Never play anything. Work in small steps, edit at once, no long planning. Write three files:
- tmp/song38.wav : the whole song, 38.0 s
- tmp/song15.wav : the first 15 s for a film that ends there; the same sound with the same level, the old fade over the last 1.3 s to exact silence at 15.0
- tmp/song_sleigh.wav : only the sleigh bells of the same mix, same level (dry and hall), 38 s, for measuring

48 kHz stereo 16 bit, C major, 160 beats a minute, a quarter 0.375 s, a bar 1.5 s. The loudest point of the whole file is -3 dB.

## A. 0 to 15 s: same tune, chords and beat as jingle.mjs, two changes
1. The sleigh bells hurt the ear: a hard "chh-chh" between 4 and 8 kHz from second 0 to 13. From now on: none at all from 0 to 1.5 s. From 1.5 s to 12 s only one soft touch on the first beat of each bar, nothing on the other beats or eighths. About 14 dB weaker than today, attack 15 to 20 ms, partials and noise between 1.5 and 3 kHz, everything falls away steeply above 3 kHz (at least 24 dB per octave). No long shake at 12 s. Goal measured in song_sleigh.wav: 4 to 8 kHz below -60 dB (RMS) in every single second.
2. The opening 0 to 1.5 s: two soft low bells (C3 at 0.0, G2 at 0.75) and a light, slow chord C E G under them. Calm and warm.
The glockenspiel gets a little rounder: attack 4 ms, partials 5.4 and 8.9 at half strength, also in the octave copy; the twinkles before and at 12 s at half strength and not above 4 kHz. Tune times stay exact.

## B. 15 to 38 s: the song goes on, as if it had never stopped
Today there was no clear tune here. Now: at most three layers at any time: (1) the tune on a soft music box, (2) one long quiet chord per bar, (3) one bass note at the start of each bar. No sleigh bells, no wind, no random tinkles, no other effects. About 4 dB quieter than seconds 6 to 12 (RMS).
- 15.0 to 16.0: the last C rings out naturally, a very light C chord stays under it. No gap, no silence, no jump in level at 15.0.
- Tune, start in seconds, note, length in quarters (G3 = midi 55, A3 57, B3 59, C4 60, D4 62, E4 64, F4 65, G4 67; play everything one octave higher than written here so that it fits the tune of part A; low G is then midi 67 and high G midi 79):
 bar 1 at 16.0: low G, E, D, C (quarters) | bar 2 at 17.5: low G (4) | bar 3 at 19.0: low G, E, D, C | bar 4 at 20.5: low A (4) | bar 5 at 22.0: low A, F, E, D | bar 6 at 23.5: low B (4) | bar 7 at 25.0: high G, high G, F, D | bar 8 at 26.5: E (4)
 bar 9 at 28.0: E, G (quarters), C (1.5), D (0.5) | bar 10 at 29.5: E (4) | bar 11 at 31.0: F, F (quarters), F (1.5), F (0.5) | bar 12 at 32.5: F, E, E (quarters), E, E (eighths) | bar 13 at 34.0: high G, high G, F, D | bar 14 at 35.5: C (4)
 After the shift: low G 67, low A 69, low B 71, C 72, D 74, E 76, F 77, high G 79.
- Chords and bass per bar: 1 C, 2 C, 3 C, 4 F, 5 F, 6 G, 7 G7, 8 C, 9 C, 10 C, 11 F, 12 C, 13 G7, 14 C. Soft fades from chord to chord. Chords lie below the tune, around C3 to C4.
- 35.5 to 38.0: the last C with a full soft chord rings out slowly and reaches silence at 38.0, not cut off. At 28.0 nothing jumps either.

The compressor and the level part at the end of the file work on the whole 38 s; the quiet part must not be pumped up. Keep array lengths in mind: everything that uses the length of the song must know the 38 s.

## Check yourself, then stop
Write sound/check-song.mjs: from song38.wav alone find start and pitch of every one of the 25 notes of part A (table in sound/check.mjs) and the 39 notes of part B, compare with the table (30 ms, right pitch); print for every second the RMS of 4 to 8 kHz and above 8 kHz for the old tmp/jingle_final.wav, for song38.wav and for song_sleigh.wav; print the RMS of each 100 ms from 14 to 17 s and 27 to 29 s. Repair what is wrong. Then write "Song finished." and stop. Don't commit.
