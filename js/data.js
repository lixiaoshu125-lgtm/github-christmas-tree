// js/data.js — talks to GitHub only. No drawing, no DOM, no assumptions about looks.
// All requests are anonymous (no token, no login) and run one after another.
//
// Public API:
//   window.GitHubData.fetchProfile(username) -> Promise<{
//       username, type, url, commits, newRepos, stars, followers, languages }>
//   window.GitHubData.SAMPLES              -> fixed numbers for testing, never hits GitHub
//
// Errors reject with a GitHubDataError whose `kind` is one of:
//   "notfound"  (404)  | "ratelimit" (403/429) | "network" | "bad"

(function () {
  "use strict";

  // The activity year the whole page is about. Deliberately fixed.
  var YEAR = 2026;
  var CACHE_MS = 60 * 60 * 1000; // remember a profile for one hour
  // v4: a profile can now be an organisation, counted in a different way, so
  // old entries (persons only, v3) must never be reused.
  var CACHE_PREFIX = "gct:profile:v4:";

  // How many languages a profile may report.
  var MAX_LANGUAGES = 6;

  // Sample numbers for ?sample=... — big / medium / small / zero.
  var SAMPLES = {
    big:    { commits: 6710, newRepos: 14, stars: 1003992, followers: 78000,
              languages: [{ name: "JavaScript", count: 40 }, { name: "TypeScript", count: 25 },
                          { name: "Python", count: 8 },     { name: "Go", count: 5 },
                          { name: "Rust", count: 3 },       { name: "CSS", count: 2 }] },
    medium: { commits: 553,  newRepos: 6,  stars: 45497,    followers: 4200,
              languages: [{ name: "JavaScript", count: 14 }, { name: "TypeScript", count: 9 },
                          { name: "Python", count: 3 },      { name: "HTML", count: 2 }] },
    small:  { commits: 4,    newRepos: 0,  stars: 194,      followers: 12,
              languages: [{ name: "Python", count: 2 }] },
    zero:   { commits: 0,    newRepos: 0,  stars: 0,        followers: 0,
              languages: [] },
    beginner: { commits: 3,    newRepos: 1,  stars: 0,       followers: 1,
              languages: [{ name: "Python", count: 1 }] },
    stars30:  { commits: 60,   newRepos: 2,  stars: 30,      followers: 18,
              languages: [{ name: "JavaScript", count: 3 }] },
    stars1000: { commits: 210, newRepos: 3,  stars: 1000,    followers: 160,
              languages: [{ name: "JavaScript", count: 6 }, { name: "Python", count: 2 }] },
    edge0:    { commits: 470,  newRepos: 5,  stars: 14611,   followers: 1191,
              languages: [{ name: "JavaScript", count: 10 }, { name: "Go", count: 4 }] },
    // Test numbers for the six classes of ornaments (steps/amounts-6.md).
    c0:       { commits: 3,    newRepos: 1,  stars: 0,       followers: 1,
              languages: [{ name: "Python", count: 1 }] },
    c30:      { commits: 60,   newRepos: 2,  stars: 30,      followers: 18,
              languages: [{ name: "JavaScript", count: 3 }] },
    c300:     { commits: 150,  newRepos: 2,  stars: 300,     followers: 80,
              languages: [{ name: "JavaScript", count: 4 }] },
    c3000:    { commits: 300,  newRepos: 3,  stars: 3000,    followers: 400,
              languages: [{ name: "JavaScript", count: 6 }, { name: "Go", count: 2 }] },
    c150000:  { commits: 2400, newRepos: 7,  stars: 150000,  followers: 21000,
              languages: [{ name: "JavaScript", count: 20 }, { name: "Go", count: 8 }] },
    max:      { commits: 20000, newRepos: 7, stars: 300000,  followers: 90000,
              languages: [{ name: "JavaScript", count: 40 }, { name: "Python", count: 20 }] }
  };

  // One profile kept by hand, on 23 December 2026. It is used only when GitHub
  // has used up its hourly questions for this very account (see fetchProfile).
  var SAVED = {
    username: "Edge0-AI",
    type: "Organization",
    url: "github.com/Edge0-AI",
    commits: 470,
    newRepos: 5,
    stars: 12667,
    followers: 1192,
    languages: [{ name: "Python", count: 3 }, { name: "C++", count: 1 }],
    savedOn: "23 December 2026"
  };

  // A fresh copy of that profile, so nobody can scribble on it. It says where
  // the numbers come from, and is never written to the cache.
  function saved() {
    return {
      username: SAVED.username,
      type: SAVED.type,
      url: SAVED.url,
      commits: SAVED.commits,
      newRepos: SAVED.newRepos,
      stars: SAVED.stars,
      followers: SAVED.followers,
      languages: SAVED.languages.map(function (l) { return { name: l.name, count: l.count }; }),
      savedOn: SAVED.savedOn,
      source: "saved"
    };
  }

  function GitHubDataError(kind, message, detail) {
    var e = new Error(message);
    e.name = "GitHubDataError";
    e.kind = kind;
    e.detail = detail;
    return e;
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function readCache(username) {
    try {
      var raw = localStorage.getItem(CACHE_PREFIX + username);
      if (!raw) return null;
      var entry = JSON.parse(raw);
      if (!entry || typeof entry.data !== "object") return null;
      if (Date.now() - entry.savedAt > CACHE_MS) {
        localStorage.removeItem(CACHE_PREFIX + username);
        return null;
      }
      return entry.data;
    } catch (err) {
      return null; // localStorage can be blocked; caching is only a bonus.
    }
  }

  function writeCache(username, data) {
    try {
      localStorage.setItem(CACHE_PREFIX + username, JSON.stringify({ savedAt: Date.now(), data: data }));
    } catch (err) {
      /* private mode, full quota, ... — fine, just not cached */
    }
  }

  // One fetch, with the status code attached and rate-limit hints kept.
  // The JSON body is awaited here, so callers get a plain object back.
  // A request that hangs for 20 seconds counts as "network".
  var GET_TIMEOUT_MS = 20 * 1000;
  function get(url) {
    var controller = null;
    var timer = null;
    if (typeof AbortController === "function") {
      controller = new AbortController();
      timer = setTimeout(function () { controller.abort(); }, GET_TIMEOUT_MS);
    }
    function done(body) {
      if (timer) clearTimeout(timer);
      return body;
    }
    return fetch(url, { headers: { Accept: "application/json" }, signal: controller ? controller.signal : undefined })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (body) {
          return done({ ok: res.ok, status: res.status, headers: res.headers, body: body });
        });
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        throw GitHubDataError("network", "The network did not answer.");
      });
  }

  // Rough "try again in about N minutes" from Retry-After / X-RateLimit-Reset.
  function waitMinutes(res) {
    var seconds = null;
    if (res && res.headers) {
      var retryAfter = res.headers.get("retry-after");
      if (retryAfter && /^\d+$/.test(retryAfter.trim())) {
        seconds = parseInt(retryAfter.trim(), 10);
      } else {
        var reset = res.headers.get("x-ratelimit-reset");
        if (reset && /^\d+$/.test(reset.trim())) {
          seconds = Math.max(0, parseInt(reset.trim(), 10) * 1000 - Date.now()) / 1000;
        }
      }
    }
    if (seconds === null || !isFinite(seconds)) return 2; // anonymous limits reset hourly
    return Math.max(1, Math.ceil(seconds / 60));
  }

  function fail(res, what) {
    if (res.status === 404) {
      return GitHubDataError("notfound", "That GitHub user does not exist.");
    }
    if (res.status === 403 || res.status === 429) {
      var mins = waitMinutes(res);
      return GitHubDataError("ratelimit",
        "GitHub answers only 60 questions an hour from one network, and they are used up. " +
        "Try again in about " + mins + " minute" + (mins === 1 ? "" : "s") + ".",
        { status: res.status, what: what, minutes: mins });
    }
    return GitHubDataError("bad", "GitHub replied " + res.status + " instead of the " + what + ".",
      { status: res.status, what: what });
  }

  function cleanName(name) {
    var s = String(name || "").trim().replace(/^\/?u\/?/i, "").replace(/\/$/, "");
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38}[A-Za-z0-9])?$/.test(s)) {
      throw GitHubDataError("bad", "That does not look like a GitHub username.");
    }
    return s;
  }

  // --- the four requests, strictly in this order ---------------------------

  function fetchUser(username) {
    return get("https://api.github.com/users/" + encodeURIComponent(username)).then(function (res) {
      if (!res.ok) throw fail(res, "profile");
      var body = res.body;
      if (!body || typeof body.login !== "string") {
        throw GitHubDataError("bad", "GitHub sent a profile we could not read.");
      }
      // Request 1 also carries the follower count — take it while we are here,
      // so we never need a fifth request.
      var followers = typeof body.followers === "number" && body.followers >= 0
        ? Math.floor(body.followers) : 0;
      // "Organization" or "User" — an organisation is never a commit author,
      // so the rest of the work is chosen from this.
      var type = body.type === "Organization" ? "Organization" : "User";
      return { login: body.login, followers: followers, type: type }; // the real spelling of the name
    });
  }

  // Request 2: commits. "user:" limits the search to repositories the person
  // themselves owns — without it GitHub also counts every fork and copy of the
  // project in other people's accounts, which inflates the number wildly
  // (2.2 million for one person, instead of about 3,955).
  function fetchCommits(username) {
    var q = "author:" + username + "+user:" + username +
            "+author-date:" + YEAR + "-01-01.." + YEAR + "-12-31";
    // encodeURIComponent turns every "+" into %2B, but GitHub's search needs the
    // pluses to stay literal separators. There are two of them now, so the
    // un-escaping must be global — replacing only the first one leaves a %2B
    // behind and GitHub answers with a 422.
    return get("https://api.github.com/search/commits?q=" + encodeURIComponent(q).replace(/%2B/g, "+") + "&per_page=1")
      .then(function (res) {
        if (!res.ok) throw fail(res, "commit count");
        var n = res.body && res.body.total_count;
        return typeof n === "number" && n >= 0 ? n : 0;
      });
  }

  // Request 3: the person's own repositories, one call, used for two things —
  // how many were created this year, and which languages the code is written in.
  function fetchRepos(username) {
    return get("https://api.github.com/users/" + encodeURIComponent(username) +
               "/repos?type=owner&sort=created&direction=desc&per_page=100")
      .then(function (res) {
        if (!res.ok) throw fail(res, "repository list");
        var repos = Array.isArray(res.body) ? res.body : [];
        var count = 0;
        var byName = {}; // language name -> count, own non-fork repos only
        var stars = 0;   // the same repos, for the star sum of an organisation
        var owned = [];  // the same repos, for counting commits one by one
        for (var i = 0; i < repos.length; i++) {
          var r = repos[i];
          if (!r || r.fork) continue;

          var created = typeof r.created_at === "string" ? r.created_at.slice(0, 4) : "";
          if (created === String(YEAR)) count++;

          var st = typeof r.stargazers_count === "number" && r.stargazers_count > 0 ? r.stargazers_count : 0;
          stars += st;
          // pushed_at is kept too: a repository nobody touched this year cannot
          // have commits in it, so we do not have to ask about it.
          if (typeof r.name === "string" && r.name) {
            owned.push({ name: r.name, stars: st,
                         pushedAt: typeof r.pushed_at === "string" ? r.pushed_at : "" });
          }

          var lang = typeof r.language === "string" ? r.language.trim() : "";
          if (!lang) continue; // GitHub does not label every repository
          byName[lang] = (byName[lang] || 0) + 1;
        }
        return { newRepos: count, languages: topLanguages(byName), stars: stars, repos: owned };
      });
  }

  // {name -> count} -> [{name, count}] biggest first, at most MAX_LANGUAGES.
  // Ties fall back to alphabetical order, so the same numbers always agree.
  function topLanguages(byName) {
    var out = [];
    var keys = Object.keys(byName);
    for (var i = 0; i < keys.length; i++) {
      out.push({ name: keys[i], count: byName[keys[i]] });
    }
    out.sort(function (a, b) {
      if (b.count !== a.count) return b.count - a.count;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
    return out.slice(0, MAX_LANGUAGES);
  }

  function fetchStars(username) {
    return get("https://api.github.com/search/repositories?q=user:" + encodeURIComponent(username) +
               "&sort=stars&order=desc&per_page=100")
      .then(function (res) {
        // 422 means the search has nothing to index for this person: count 0.
        if (res.status === 422) return 0;
        if (!res.ok) throw fail(res, "star search");
        var items = res.body && Array.isArray(res.body.items) ? res.body.items : [];
        var total = 0;
        for (var i = 0; i < items.length; i++) {
          var n = items[i] && items[i].stargazers_count;
          if (typeof n === "number" && n > 0) total += n;
        }
        return total;
      });
  }

  // The page number of rel="last" in a Link header, or null when there is none.
  function lastPage(link) {
    if (!link) return null;
    var parts = link.split(",");
    for (var i = 0; i < parts.length; i++) {
      if (!/rel="last"/i.test(parts[i])) continue;
      var m = parts[i].match(/<([^>]+)>/);
      if (!m) return null;
      var q = m[1].match(/[?&]page=(\d+)/);
      return q ? parseInt(q[1], 10) : null;
    }
    return null;
  }

  // An organisation is never a commit author, so the commits of the year are
  // counted per repository instead: repos/OWNER/REPO/commits for the year, one
  // request after another, at most 30 repositories, the ones with most stars
  // first. The last page number in the Link header is the count; without a
  // Link header the answer itself (0 or 1) is the count. An empty repository
  // answers 409: that is 0. Any other failure fails the whole profile.
  // A repository whose pushed_at is earlier than the first of January cannot
  // have commits in this year: count 0, no question asked. No pushed_at at all
  // means we cannot judge, so we ask.
  function fetchOrgCommits(login, repos) {
    var list = repos.slice().sort(function (a, b) {
      if (b.stars !== a.stars) return b.stars - a.stars;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    }).slice(0, 30);
    var since = YEAR + "-01-01T00:00:00Z";
    var until = YEAR + "-12-31T23:59:59Z";
    function one(i, total) {
      if (i >= list.length) return Promise.resolve(total);
      var repo = list[i];
      // Nothing pushed before this year began: 0 commits, without asking.
      if (repo.pushedAt && repo.pushedAt < since) return one(i + 1, total);
      return get("https://api.github.com/repos/" + encodeURIComponent(login) + "/" +
                 encodeURIComponent(repo.name) + "/commits?since=" + since + "&until=" + until + "&per_page=1")
        .then(function (res) {
          if (res.status === 409) return one(i + 1, total); // empty repository
          if (!res.ok) throw fail(res, "commits of " + repo.name);
          var n = lastPage(res.headers && res.headers.get ? res.headers.get("link") : null);
          if (n === null) n = Array.isArray(res.body) ? res.body.length : 0;
          return one(i + 1, total + n);
        });
    }
    return one(0, 0);
  }

  function fetchProfile(username) {
    var name = cleanName(username);
    var cached = readCache(name);
    if (cached) return Promise.resolve(cached);
    var wanted = name.toLowerCase(); // the name as it was asked for, in any spelling

    return fetchUser(name) // 1: login + followers + type
      .then(function (u) {
        if (u.type !== "Organization") {
          // A person: the four requests, in the same order, exactly as before.
          return fetchCommits(u.login).then(function (c) { // 2: commits
            return fetchRepos(u.login).then(function (r) { // 3: repos + languages
              return fetchStars(u.login).then(function (s) { // 4: stars
                return { login: u.login, type: u.type, followers: u.followers, commits: c,
                         newRepos: r.newRepos, languages: r.languages, stars: s };
              });
            });
          });
        }
        // An organisation: request 3 gives the new repos, the languages and the
        // stars of these same repos; the commits come one repository at a time.
        return fetchRepos(u.login).then(function (r) {
          return fetchOrgCommits(u.login, r.repos).then(function (c) {
            return { login: u.login, type: u.type, followers: u.followers, commits: c,
                     newRepos: r.newRepos, languages: r.languages, stars: r.stars };
          });
        });
      })
      .then(function (raw) {
        var data = {
          username: raw.login,
          type: raw.type,
          url: "github.com/" + raw.login,
          commits: raw.commits,
          newRepos: raw.newRepos,
          stars: raw.stars,
          followers: raw.followers,
          languages: raw.languages,
          source: "github",
          fetchedAt: Date.now()
        };
        writeCache(raw.login, data);
        return data;
      })
      .catch(function (err) {
        // The hourly questions are used up: for this one account answer from
        // the saved numbers. It is never cached, so live numbers come back
        // by themselves as soon as GitHub answers again.
        if (err && err.kind === "ratelimit" && wanted === "edge0-ai") return saved();
        throw err;
      });
  }

  function sample(kind) {
    var s = SAMPLES[String(kind || "medium").toLowerCase()];
    if (!s) return null;
    return {
      username: "Sample",
      commits: s.commits,
      newRepos: s.newRepos,
      stars: s.stars,
      // A fresh copy each time, so nobody can scribble on the shared sample.
      followers: s.followers,
      languages: s.languages.map(function (l) { return { name: l.name, count: l.count }; }),
      url: "", // a sample is not on GitHub
      source: "sample:" + String(kind).toLowerCase(),
      fetchedAt: Date.now()
    };
  }

  window.GitHubData = {
    YEAR: YEAR,
    fetchProfile: fetchProfile,
    sample: sample,
    saved: saved,
    samples: Object.keys(SAMPLES),
    GitHubDataError: GitHubDataError
  };
})();
