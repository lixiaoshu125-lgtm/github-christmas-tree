// sound.js — the quiet music for the page. Plain script, no modules; it also
// works when the page is opened by double click. Public API:
// window.TreeSound = { arm, start, stop }.
(function () {
  "use strict";

  var audio = null, btn = null, styleEl = null;
  var started = false;    // start() came after arm(), so the arming must not pause
  var wasPlaying = false; // playing before the tab was hidden
  var KEY = "tree-music";

  function offChosen() {
    try { return localStorage.getItem(KEY) === "off"; } catch (e) { return false; }
  }
  function save(value) {
    try { localStorage.setItem(KEY, value); } catch (e) { /* storage can be blocked */ }
  }

  // the button and its own style, made here, fixed in the top left corner
  function makeSwitch() {
    if (styleEl) return;
    styleEl = document.createElement("style");
    styleEl.textContent =
      "#snd{position:fixed;top:2vh;left:3vw;min-width:40px;min-height:40px;" +
      "padding:0;border:0;background:none;box-shadow:none;cursor:pointer;" +
      "font:400 max(2.6vh,18px) \"Helvetica Neue\",\"Segoe UI\",Arial,sans-serif;" +
      "line-height:1;color:rgba(255,255,255,0.8);opacity:1;" +
      "text-shadow:0 0 1.2vh rgba(0,0,0,0.9),0 0.1vh 0.4vh rgba(0,0,0,0.9);" +
      "-webkit-tap-highlight-color:transparent;}" +
      "#snd svg{width:1.4em;height:1.4em;display:block;" +
      "filter:drop-shadow(0 0 1.2vh rgba(0,0,0,0.9)) drop-shadow(0 0.1vh 0.4vh rgba(0,0,0,0.9));}" +
      "#snd:focus{outline:none;}" +
      "#snd:focus-visible{outline:2px solid rgba(255,255,255,0.9);outline-offset:0.3vh;}";
    document.head.appendChild(styleEl);

    btn = document.createElement("button");
    btn.id = "snd";
    btn.type = "button";
    btn.setAttribute("aria-pressed", "false");
    if (btn.addEventListener) btn.addEventListener("click", toggle);
    document.body.appendChild(btn);
  }

  function paint() {
    if (!btn) return;
    var on = !!audio && !audio.paused && !audio.muted; // the muted arming is not playing
    var body = '<path d="M3 9h4l5-4v14l-5-4H3z"/>';
    var waves = '<path d="M16.5 9.2c1.4 1.4 1.4 4.2 0 5.6"/><path d="M18.7 6.6c2.7 2.7 2.7 8.7 0 11.2"/>';
    var cross = '<path d="M17.2 9.4l5.2 5.2M22.4 9.4l-5.2 5.2"/>';
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none">' +
      '<g fill="currentColor">' + body + '</g><g fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round">' + (on ? waves : cross) + '</g></svg>';
    var word = on ? "Music off" : "Music on";
    btn.setAttribute("aria-label", word);
    btn.setAttribute("title", word);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function quiet(p) { if (p && p.then) p.then(function () {}, function () {}); }

  function ensureAudio() {
    if (audio) return audio;
    audio = document.createElement("audio");
    audio.src = "sound/jingle.mp3";
    audio.preload = "auto";
    audio.loop = true;
    audio.volume = 0.5;
    audio.muted = true;             // silent until start or a click on the switch
    audio.addEventListener("play", paint);
    audio.addEventListener("pause", paint);
    audio.addEventListener("volumechange", paint);   // unmuted while the arming still played: no new play event comes
    audio.addEventListener("error", paint);
    return audio;
  }

  function arm() {
    ensureAudio();
    started = false;
    // a play while muted, so the browser lets a later play go through
    var p = audio.play();
    if (p && p.then) {
      p.then(function () {
        if (!started) audio.pause();  // silent again, unless the film already began
      }, function () { /* nothing, the browser is the boss */ });
    }
  }

  function start() {
    ensureAudio();
    makeSwitch();
    btn.style.display = "";
    started = true;
    paint();                             // the picture for the moment
    if (offChosen()) return;             // the visitor turned the music off before
    audio.muted = false;
    audio.currentTime = 0;
    quiet(audio.play());   // refused: the switch simply stays "off"
  }

  function stop() {
    if (audio) audio.pause();
    if (btn) btn.style.display = "none";
  }

  function toggle() {
    ensureAudio();
    if (audio && !audio.paused && !audio.muted) {
      audio.pause();
      save("off");
      paint();
    } else {
      audio.muted = false;
      var p = audio.play();
      if (p && p.then) p.then(function () { save("on"); paint(); }, function () { paint(); });
      else paint();
    }
  }

  document.addEventListener("visibilitychange", function () {
    if (!audio) return;
    var playing = !audio.paused && !audio.muted;
    if (document.hidden) { if (playing) { wasPlaying = true; audio.pause(); } }
    else if (wasPlaying) { wasPlaying = false; quiet(audio.play()); }
  });

  window.TreeSound = { arm: arm, start: start, stop: stop };
})();
