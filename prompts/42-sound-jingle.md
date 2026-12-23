# Sound version 2: the chorus of Jingle Bells

Write a new file sound/jingle.mjs (sound/make.mjs stays). Plain node, no packages, no recordings, fixed seed; copy the instruments, hall, level part from sound/make.mjs. Call: node sound/jingle.mjs OUT.wav . 15.0 s, stereo, 48 kHz, 16 bit.
The tune is from 1857 and free; only the melody is used. C major, 160 beats a minute, a quarter = 0.375 s, a bar = 1.5 s.

Melody, start time in seconds, note, length in quarters (C5 = midi 72, D5 = 74, E5 = 76, F5 = 77, G5 = 79):
bar 1: 1.5 E5 1 | 1.875 E5 1 | 2.25 E5 2
bar 2: 3.0 E5 1 | 3.375 E5 1 | 3.75 E5 2
bar 3: 4.5 E5 1 | 4.875 G5 1 | 5.25 C5 1.5 | 5.8125 D5 0.5
bar 4: 6.0 E5 4
bar 5: 7.5 F5 1 | 7.875 F5 1 | 8.25 F5 1.5 | 8.8125 F5 0.5
bar 6: 9.0 F5 1 | 9.375 E5 1 | 9.75 E5 1 | 10.125 E5 0.5 ... see note
bar 7: 10.5 G5 1 | 10.875 G5 1 | 11.25 F5 1 | 11.625 D5 1
bar 8: 12.0 C5 4
Note on bar 6: F quarter, E quarter, E quarter, then two eighths E E: 10.125 E5 0.5 and 10.3125 E5 0.5.

Instruments:
- Glockenspiel plays the melody, clear and in front, exactly in time (no random shift), each note damped when the next one begins so that repeated notes are heard one by one. From bar 5 on also softly one octave higher.
- Sleigh bells: from 0.0 s. Short bright shakes (many small metallic partials between 3 and 9 kHz plus a little filtered noise, 60 to 90 ms), on every quarter, lighter ones on the eighths between. 0 to 1.5 s they are alone and begin the piece: four quarters, getting louder. They stop at 12.0 s with one long shake that dies away.
- Bars 3 and 4: soft music box chords on beats 1 and 3.
- From bar 5: bass (root on beat 1, fifth on beat 3, round and soft) and chords. From bar 5 a warm choir pad "aah" (detuned voices, formants near 700 and 1100 Hz, slow attack), softly, fuller in bar 7.
- Chords: bars 1 to 4 C, bar 5 F, bar 6 C, bar 7 G7, bar 8 C.
- 12.0 s: the last C with full chord C E G C, one deep soft bell and a rising shimmer of tiny bells for 1 s (the star on the tree lights up). 12 to 15 s everything rings out and becomes quiet slowly; exactly silent at 15.0 s, no cut.
It gets fuller bar by bar, like the tree in the film.
Level: peak -3 dB, loud part (3 to 12 s) mean about -19 dB as in make.mjs. The melody at least 6 dB above everything else in its own pitch range.

Check yourself: a small script that finds from the written WAV the start and pitch of every melody note and compares with the table. Write to tmp/jingle.wav . Then "Jingle finished."
