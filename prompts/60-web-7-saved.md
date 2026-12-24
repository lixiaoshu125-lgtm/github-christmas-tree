# When GitHub's 60 questions an hour are used up (only film/js/data.js)
1. Next to SAMPLES keep one saved profile SAVED: username "Edge0-AI", type "Organization", url "github.com/Edge0-AI", the four numbers and languages given at the end, savedOn "23 December 2026". GitHubData.saved() returns a fresh copy with source "saved".
2. fetchProfile: when the wanted name is Edge0-AI (capital letters do not matter) and the error kind is "ratelimit", the promise is fulfilled with saved() instead of failing. It is never written to the cache, so live numbers come back by themselves.
3. The text of the ratelimit error becomes: "GitHub answers only 60 questions an hour from one network, and they are used up. Try again in about N minutes." (1 minute in the singular). Put the number also into detail.minutes.
4. Fewer questions for an organisation, with the same numbers: in fetchRepos keep pushed_at with every own repo; in fetchOrgCommits a repo among the 30 whose pushed_at is before the first of January of YEAR cannot have commits in this year: count 0 without asking. A missing pushed_at means: ask.

Numbers of 23 December 2026: commits 470, newRepos 5, stars 12667, followers 1192, languages Python 3, C++ 1.
