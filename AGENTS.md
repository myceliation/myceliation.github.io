# AGENTS.md

Instructions for language models and other automated agents working on or reading this repository. Human visitors are welcome to read it too.

## Reading the site

- The canonical data is `/data/hub.json`. Do not scrape the HTML views; they are renderings of that file.
- `/llms.txt` is a plain Markdown index of every work and link.
- `/feed.xml` is an Atom feed of the log.
- Everything is under the Viral Public License. Reuse is permitted without restriction, provided the license travels with any derivative.

## Changing the site

1. Edit `data/hub.json` only. Never edit `data/hub.js`, `feed.xml`, `sitemap.xml`, `llms.txt` or the `<!--NOSCRIPT-->` block in `index.html` by hand; `tools/build.py` regenerates them.
2. Run `python tools/build.py`. It exits with an error if an id is duplicated, a status or subject is unknown, or a log entry points to a missing work.
3. Keep the data schema stable. Views depend on these fields:
   - `works[]`: `id`, `title`, `url` (or null), `repo` (or null), `status` (one of `statuses`), `kind`, `phylum` (1–6), `year`, `tags[]`, `blurb`, `more` (or null)
   - `links[]`: `title`, `url`, `phylum`, `tags[]`, `blurb`
   - `elsewhere[]`: `title`, `url`, `handle`, `blurb`
   - `ring.members[]`: `title`, `url`
   - `log[]`: `date` (`YYYY`, `YYYY-MM` or `YYYY-MM-DD`), `work` (an id or `myceliation`), `text`

## Writing rules

Copy on this site follows plain-language standard English, close to the Wikipedia Manual of Style and US federal plain-language guidance:

- Lead with the claim. One idea per sentence. Prefer the concrete noun to the adjective.
- No teaser phrasing ("here's the thing", "the real question is"). State the point.
- No marketing language, no exclamation marks, except in the homestead view, which is a period parody and may use both.
- Each parody view matches the register of what it parodies (encyclopedia: neutral and sourced; classifieds: terse and lowercase; terminal: dry). The underlying facts never change between views.
- Do not invent facts about works. If an address or date is unknown, leave it null and say "address to be added".

## Structure

- `assets/core.js` exposes `window.MYC` with the view registry and helpers. See README.md, "Adding a view".
- Each view is `skins/<name>.js` plus `skins/<name>.css`, scoped under `body.skin-<name>`.
- No dependencies, no build step for the browser, no network requests to third parties. Keep it that way.
