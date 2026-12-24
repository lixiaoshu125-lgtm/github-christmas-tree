// start.js — the start page: one field for a GitHub link or username.
// No drawing here; main.js shows the page and draws the picture behind it.
// Public API: window.StartPage = { show(message, name, kind) }.
(function () {
  "use strict";

  var form = document.getElementById("gform");
  var field = document.getElementById("gname");
  var button = document.getElementById("ggo");
  var msg = document.getElementById("gmsg");
  var busy = false;
  var savedBtn = null;      // the quiet button under the message, only for the saved tree

  // a window higher than wide: the block is centred at the top, everything by vw
  function setPortrait() {
    var de = document.documentElement;
    var tall = innerHeight > innerWidth;
    if (tall) { if (de.className.indexOf("portrait") < 0) de.className = de.className ? de.className + " portrait" : "portrait"; }
    else { de.className = de.className.replace(/(^|\s)portrait(\s|$)/g, " ").trim(); }
  }
  setPortrait();
  window.addEventListener("resize", setPortrait);

  // --- the letters in the field keep their size, and only get smaller, just
  // enough, when the text is wider than the field; they grow back when the
  // text gets shorter. This works for typing, for pasting and for resizing.
  var ruler = null;        // a hidden copy of the field, only to know how wide the text is
  var STEP = 0.1;          // px: the letters move in small steps, never in jumps
  var fitWaiting = false;  // one fit per frame, so typing stays smooth

  function rulerFor() {
    if (!ruler) {
      ruler = document.createElement("span");
      ruler.style.cssText = "position:absolute;left:-9999px;top:0;white-space:pre;visibility:hidden;";
      document.body.appendChild(ruler);
    }
    var cs = window.getComputedStyle(field);
    ruler.style.fontFamily = cs.fontFamily;
    ruler.style.fontWeight = cs.fontWeight;
    ruler.style.fontStyle = cs.fontStyle;
    ruler.style.letterSpacing = cs.letterSpacing;
    return cs;
  }

  function fitField() {
    if (!field) return;
    // the page's own size first: take our own size off before reading
    field.style.fontSize = "";
    var cs = rulerFor();
    var base = parseFloat(cs.fontSize) || 0;             // the size of today, from the css
    var pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    var room = field.clientWidth - pad - 1;              // one pixel of room, nothing more
    var floor = (innerHeight > innerWidth ? 1.5 : 2.4) * innerHeight / 100;  // never below this

    var want = base;
    if (field.value && base > 0 && room > 0) {
      ruler.style.fontSize = base + "px";
      ruler.textContent = field.value;
      var wide = ruler.getBoundingClientRect().width;
      if (wide > room) want = base * room / wide;         // just enough so all of it fits
    }
    if (want < floor) want = floor;
    if (want > base) want = base;
    want = Math.round(want / STEP) * STEP;               // small steps only
    if (want >= base - STEP) field.style.fontSize = "";  // grow back to the size of the page
    else field.style.fontSize = want.toFixed(1) + "px";
  }

  function askFit() {
    if (fitWaiting || !field) return;
    fitWaiting = true;
    var run = function () { fitWaiting = false; fitField(); };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run);
    else setTimeout(run, 16);
  }
  if (field && field.addEventListener) {
    field.addEventListener("input", askFit);   // typing and pasting alike
    field.addEventListener("change", askFit);
  }
  window.addEventListener("resize", askFit);

  // "https://github.com/NAME/REPO?x=1#y" -> "NAME"; "  @NAME  " -> "NAME";
  // "github.com/orgs/NAME" -> "NAME"; nothing usable -> null.
  function parseName(text) {
    var s = String(text || "").trim();
    if (!s) return null;
    var h = s.indexOf("?"); if (h >= 0) s = s.slice(0, h);
    var f = s.indexOf("#"); if (f >= 0) s = s.slice(0, f);
    s = s.trim();
    if (!s) return null;
    // drop a scheme and a host, whatever the person pasted
    var m = s.match(/^(?:https?:\/\/)?(?:www\.)?github(?:\.com)?[\/:]+(.*)$/i);
    var rest = m ? m[1] : s;
    rest = rest.replace(/^\/+/, "");
    var parts = rest.split("/");
    var name = parts[0] || "";
    if (/^orgs$/i.test(name)) name = parts[1] || "";
    if (name.charAt(0) === "@") name = name.slice(1);
    // what is left must read like a GitHub name: letters, digits, one dash
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38}[A-Za-z0-9])?$/.test(name)) return null;
    return name;
  }

  function setMessage(text) {
    var t = text || "";
    if (!msg) return;
    msg.textContent = t;
    // a long message must be readable, not cut off with dots
    if (t.length > 60) { msg.style.whiteSpace = "normal"; msg.style.height = "auto"; msg.style.lineHeight = "1.35"; msg.style.paddingBottom = "0.2em"; }
    else { msg.style.whiteSpace = ""; msg.style.height = ""; msg.style.lineHeight = ""; msg.style.paddingBottom = ""; }
  }

  // made once, by script, right after the message line; hidden unless it is the
  // saved tree of Edge0-AI. It looks like #ggo, only quiet: no fill, just a border.
  function savedButton() {
    if (!savedBtn) {
      savedBtn = document.createElement("button");
      savedBtn.id = "gsaved";
      savedBtn.type = "button";
      savedBtn.textContent = "See the tree of Edge0-AI";
      savedBtn.style.cssText =
        "display:none;height:calc(8.4 * var(--u));box-sizing:border-box;" +
        "font-family:\"Helvetica Neue\", \"Segoe UI\", Arial, sans-serif;" +
        "font-weight:700;font-size:calc(2.8 * var(--u));line-height:1;" +
        "color:#ffd873;letter-spacing:0.02em;" +
        "background:rgba(5,8,15,0.72);border:1px solid rgba(255,216,115,0.75);cursor:pointer;" +
        "border-radius:calc(1.2 * var(--u));padding:0 calc(2.6 * var(--u));" +
        "white-space:nowrap;margin-top:calc(1.6 * var(--u));";
      if (msg && msg.parentNode) msg.parentNode.insertBefore(savedBtn, msg.nextSibling);
      savedBtn.addEventListener("click", function () {
        // the music may only start from a click, too
        if (window.TreeSound && window.TreeSound.arm) window.TreeSound.arm();
        var d = window.GitHubData && window.GitHubData.saved ? window.GitHubData.saved() : null;
        if (d && window.TreeFilm && window.TreeFilm.grow) { window.TreeFilm.grow(d); return; }
        go(d && d.username ? d.username : "Edge0-AI");  // the old way, if there is no film to grow
      });
    }
    return savedBtn;
  }

  function showSaved(on) {
    savedButton().style.display = on ? "inline-block" : "none";
  }

  function show(message, name, kind) {
    // make sure the page is the start page, then say something and take the focus
    var de = document.documentElement;
    if (de.className.indexOf("ask") < 0) de.className = de.className.replace(/(^|\s)(pending|gone|still)(\s|$)/g, " ").trim();
    if (de.className.indexOf("ask") < 0) de.className = de.className ? de.className + " ask" : "ask";
    busy = false;
    if (button) button.disabled = false;
    if (name && field && !field.value) field.value = name;   // the name stays in the field
    askFit();                                                  // the name may be long
    setMessage(message || "");
    showSaved(kind === "ratelimit");                          // quiet button for the saved tree
    if (field) { try { field.focus(); } catch (e) { /* the page has no focus yet */ } }
  }

  function go(name) {
    var path = location.pathname;
    var hash = location.hash;
    // the switch for recordings stays in the address
    var full = /[?&]quality=full(&|$)/.test(location.search) ? "&quality=full" : "";
    location.replace(path + "?user=" + encodeURIComponent(name) + full + hash);
  }

  function submit(ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (busy) return;
    var name = parseName(field ? field.value : "");
    if (!name) {
      setMessage("That does not look like a GitHub name or link.");
      showSaved(false);                                       // no new name, no saved tree yet
      if (field) { try { field.focus(); } catch (e) { } }
      return;
    }
    // still inside the click: only here a browser lets music start
    if (window.TreeSound && window.TreeSound.arm) window.TreeSound.arm();
    showSaved(false);                                         // a new name: hide the quiet button
    busy = true;
    if (button) button.disabled = true;
    setMessage("Reading GitHub...");
    if (!window.GitHubData || !window.GitHubData.fetchProfile) {
      busy = false;
      if (button) button.disabled = false;
      setMessage("GitHub sent something unexpected. Please try again in a minute.");
      return;
    }
    var p = window.GitHubData.fetchProfile(name);
    if (p && p.then) {
      p.then(function (data) {
        var real = data && data.username ? data.username : name;
        busy = false;
        if (data && window.TreeFilm && window.TreeFilm.grow) {
          window.TreeFilm.grow(data);                         // grow here, no new page
          return;
        }
        go(real);                                             // the old way, if there is no film to grow
      }, function (err) {
        busy = false;
        if (button) button.disabled = false;
        var kind = err && err.kind ? err.kind : "";
        var text;
        if (kind === "notfound") {
          text = "No GitHub account called " + name + ". Check the spelling and try again.";
        } else if (kind === "ratelimit") {
          text = err.message ? String(err.message) : "GitHub's rate limit was hit — try again in a minute.";
        } else if (kind === "network") {
          text = "GitHub did not answer. Check your connection and try again.";
        } else {
          text = "GitHub sent something unexpected. Please try again in a minute.";
        }
        setMessage(text);
        showSaved(kind === "ratelimit");                      // quiet button for the saved tree
        if (field) { try { field.focus(); } catch (e) { } }
      });
    } else {
      // a plain object came back, not a promise
      var real = p && p.username ? p.username : name;
      busy = false;
      if (p && window.TreeFilm && window.TreeFilm.grow) {
        window.TreeFilm.grow(p);                              // grow here, no new page
        return;
      }
      go(real);                                               // the old way, if there is no film to grow
    }
  }

  if (form) {
    if (form.addEventListener) form.addEventListener("submit", submit);
    else form.onsubmit = submit;
  }
  if (button && button.addEventListener) button.addEventListener("click", submit);

  window.StartPage = { show: show };
})();
