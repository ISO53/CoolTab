# CoolTab Benchmarks

`bench.mjs` compares CoolTab against the default new tab pages of the
Chromium browsers installed on this machine.

**Measured:** load time, FCP, LCP, long tasks, request count, JS heap (10
cold opens, medians) and idle script/task CPU, layouts, DOM nodes, heap
(60s window after a 30s settle).

## Run

```bash
npm run bench                          # all detected subjects
npm run bench -- cooltab brave         # subset
npm run bench -- --runs=10 --settle=30 --samples=12
```

Results go to `benchmark/results/<subject>.json` (raw runs + medians) and
a console summary. Commit the results: they back the numbers on the
website's benchmark page.

Notes:
- Chrome 137+ and Brave block `--load-extension`, so CoolTab runs in Edge
  (same Chromium engine). Override with `--cooltab-host=chrome`.
- The script fails if the extension did not actually take over the new tab.
- For fair numbers: clean profile, other extensions off, laptop plugged in.
