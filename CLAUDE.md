# The Lokal concept site

Read `DESIGN.md` first. It wins over any skill's taste.

## Skills in this project
These live in `.claude/skills` on the author's computer and are not in the repository.
- `impeccable`: critique and polish. Installed as instructions only. Its launcher and engine are left out on purpose: do not download or run them. Use its written fallback and Playwright screenshots instead.
- `improve-animations`: motion review.
- Exact versions are in `.claude/skills/SOURCES.json`. Read the changes before updating.

## Working here
- After any change, run `node "%USERPROFILE%\.agents\skills\site-kit\tools\check.mjs" .` from this folder (in PowerShell use `$env:USERPROFILE`). This site's states and tests are in `site-kit.config.mjs`.
- After editing `art/`, run `node art/build-art.mjs <piece>` and let it finish before taking screenshots.
- Script order matters: `mural.js`, `app.js`, `menu.js`, `back.js`.
- Check both sides, at phone, tablet, and desktop sizes, plus reduced motion.
