# The README for everybody
Change only two new files in the main folder: README-release.md and LICENSE-release. Read README.md. Edit at once, no long planning. Plain friendly English, short sentences.

The release folder holds: README.md (this file), index.html, main.js, start.js, sky.js, lake.js, magic.js, js/data.js, lib/three.bundle.js with lib/LICENSE-three.txt, sound/song.mjs, prompts/. It was tested: index.html opens directly from the disk by a double click, no server, no installation, no build step, no token.
Repository: https://github.com/lixiaoshu125-lgtm/github-christmas-tree

Order of the README:
1. Title "Grow your GitHub Christmas tree". One sentence: a 15 second film in the browser, grown from your public GitHub numbers.
2. "Let your AI assistant set it up". One sentence, then one code block to copy, exactly this text:
   Set up this project for me: https://github.com/lixiaoshu125-lgtm/github-christmas-tree
   Download it into a new folder here (git clone, or the ZIP). There is nothing to install or build.
   Then open index.html in my browser, so that I see the start page. Do not change any files.
3. "Or do it yourself": 1. Download: green button Code, Download ZIP, unpack it. 2. Double-click index.html. 3. Paste your GitHub link or type your username, press "Grow my tree". A small note: if your browser blocks local pages, run "python -m http.server 8000" in the folder and open http://localhost:8000.
4. "What the numbers do": table of the six classes (stars, turns, star ornaments, balls); commits and followers fine-tune them; new repos are the gifts, at most 7; from 10,000 stars the night lights up, from 100,000 shooting stars.
5. "What is counted": the four numbers for a person and for an organisation, year 2026, short; the limits (first 100 repositories; commits of an organisation from at most 30).
6. "If it does not work": name not found; GitHub's limit of 60 anonymous questions an hour per internet address (a person needs 4, an organisation 2 plus one per repository), the page says when to try again; no network.
7. "Privacy": the name you type goes only to GitHub's public API; the numbers stay in your own browser for one hour.
8. "Music": sound/song.mjs makes it by calculation: node sound/song.mjs FOLDER. The page itself is silent.
9. "How it was made": the code was written by the model Edge0 145B from plain English prompts, over many rounds; the prompts are in prompts/. Checking the pictures and rendering the film was done with other tools, which are not in this folder.
10. "Libraries": three.js r188, MIT, licence text in lib/LICENSE-three.txt. Tune: Jingle Bells, 1857, public domain.
11. "Not tested": phones, Safari, Firefox.
12. "Licence": MIT, see LICENSE. Copyright (c) 2026 lixiaoshu125-lgtm.
Also make the file LICENSE-release: the standard MIT licence text with "Copyright (c) 2026 lixiaoshu125-lgtm".
In "Music" also say: with the word long as second argument it writes song67.wav, the 67 second version.
Write "Release finished." and stop. Do not commit.
