# The lines at the bottom must always be visible (only film/index.html)
A visitor says that the last line "github.com/name" is covered. It stands at 94vh; in the browser of a phone 100vh is higher than the part you can really see, because of the bar at the bottom.
1. #url and #line are placed from the bottom, never from the top. In all windows: --safe is env(safe-area-inset-bottom, 0px). #url: bottom = max(2.8vh, 14px) + --safe, font size max(2.6vh, 15px), line-height 1.25. #line: height auto, bottom = the bottom of #url + its line height + max(2.4vh, 12px). The numbers max(6vh, 26px), the words max(2.5vh, 11px). So at 1920 x 1080 it looks as today. #shade: height max(26vh, 130px) + --safe. Left and right padding also at least env(safe-area-inset-left / right).
2. The upright phone (html.portrait) keeps its own grid of two by two that is already there, but adds --safe to its bottom values too.
3. Long names: #url never breaks and never leaves the window: white-space nowrap, and its font size is at most calc(172vw / var(--len, 24)), where --len is the number of letters, set later by the script.
4. The canvas: position fixed, left 0, top 0, width 100vw, height 100vh and then 100dvh for browsers that know it, still with !important, so that it always fills exactly the visible part.
5. #start in the upright window: also use dvh where it now uses vh for its padding.
Everything else stays.
