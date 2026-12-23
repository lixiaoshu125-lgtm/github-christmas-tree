# Grow your GitHub Christmas tree

A 15 second film in the browser, grown from your public GitHub numbers.

## Let your AI assistant set it up

Copy this one sentence to your assistant and nothing else.

```
Set up this project and open it: https://github.com/lixiaoshu125-lgtm/github-christmas-tree
```

Notes for the assistant that reads this README:

- Download the project into a new folder inside the current folder, with git clone or the ZIP.
- There is nothing to install, to build or to start. No server is needed.
- Do not change any files.
- Open index.html of that folder in the default browser of the person, so that the start page
  "Grow your GitHub tree" appears.
- Then say in one or two sentences that it is open, and that one types a GitHub link or username
  there.

The command that opens the file:

- Windows: `start index.html`
- macOS: `open index.html`
- Linux: `xdg-open index.html`

## Or do it yourself

1. Download: press the green button Code, then Download ZIP, and unpack it.
2. Double-click index.html.
3. Paste your GitHub link or type your username, then press "Grow my tree".

If your browser blocks local pages, run `python -m http.server 8000` in the folder and open
http://localhost:8000.

## What the numbers do

Your stars pick one of six classes. The class sets the tree.

| stars | class | turns of the string | star ornaments | balls |
|---|---|---|---|---|
| 0 – 9 | 1 | 2 | 3 | 5 |
| 10 – 99 | 2 | 3 | 8 | 12 |
| 100 – 999 | 3 | 4 | 15 | 22 |
| 1,000 – 9,999 | 4 | 5 | 26 | 37 |
| 10,000 – 99,999 | 5 | 6 | 40 | 55 |
| 100,000 and more | 6 | 8 | 60 | 80 |

Your commits and followers fine-tune them. They move the lamps and the balls a little, by at most
10 %. Your new repositories are the gifts under the tree. Never more than 7, and none when you
have none. From 10,000 stars the night lights up. From 100,000 stars shooting stars come too.

## What is counted

The year is 2026. Four numbers are read for one name.

For a person: commits in their own repositories, stars of those repositories, new repositories made
in 2026, and followers.

For an organisation: commits on the default branch of its repositories, the stars of those same
repositories, new repositories made in 2026, and followers.

Limits: only the first 100 repositories are read. Commits of an organisation come from at most 30
repositories.

## If it does not work

- The name is not found. Check the spelling.
- GitHub has a limit of 60 anonymous questions an hour, for one internet address. A person needs 4
  questions. An organisation needs 2, plus one for each repository. The page tells you when to try
  again.
- There is no network. The page cannot get the numbers. Try again when the network is back.

## Privacy

The name you type goes only to GitHub's public API. The numbers stay in your own browser for one
hour. Nothing is sent anywhere else.

## Recording a video

On a slow computer the live film lowers its own drawing size, so that it stays fluent. For a
recording on a fast computer, add quality=full to the address: index.html?quality=full. The film
then always draws in the full size of the window and never lowers it. The start page opens as
usual, and the switch stays in the address when you go on to the film and back. On a computer
without a graphics card the film can stutter with this switch.

## Music

The page itself is silent.

The tune lives in a small file. It makes the sound by calculation, with plain node:

```
node sound/song.mjs FOLDER
```

Give the word `long` as second argument and it writes song67.wav instead: the 67 second version.

```
node sound/song.mjs FOLDER long
```

## How it was made

The code was written by the model Edge0 145B, from plain English prompts, over many rounds. The
prompts are in the folder prompts/. Three lines in start.js, which keep the recording switch in the address,
were added by another AI model during checking.

Checking the pictures and rendering the film was done with other tools. Those tools are not in
this folder.

## Libraries

- three.js r188, MIT licence. The licence text is in lib/LICENSE-three.txt.
- The tune is "Jingle Bells", from 1857, public domain.

## Not tested

Phones, Safari, and Firefox.

## Licence

MIT. See the file LICENSE.

Copyright (c) 2026 lixiaoshu125-lgtm
