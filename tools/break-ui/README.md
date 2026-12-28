# break-ui check

Runs every page at phone and tablet sizes, with the real content and with
worst-case content, and lists overflow, clipped text, overlaps and small targets.

1. Copy the repo without `.git` to a temp folder and link `node_modules`.
2. `python3 tools/break-ui/fixture.py <copy>`, then `SHOW_DRAFTS=1 npx astro build` in both.
3. Serve each `dist` (clean URLs) and run `node tools/break-ui/audit.cjs <origin> <label>`.

Both runs should report 0 findings. The worst-case content never ships.
