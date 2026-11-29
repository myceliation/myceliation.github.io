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

Each view is a parody of a kind of site from a particular period, and its copy follows the writing standards of that period. The facts never change between views; only the register does. Do not invent facts about works. If an address or date is unknown, leave it null.

The site gives no clearly defined locations: no states, counties, towns or regions in any description, tag or link note.

| View | Period | Standard to follow |
|---|---|---|
| plain | academic homepage, 1993–1999 | Tim Berners-Lee, *Style Guide for Online Hypertext* (W3C, 1992–98): say what the page is, use meaningful link text, sign and date the page. Jakob Nielsen, "How Users Read on the Web" (1997): short, scannable, objective. |
| search (Spore) | search engine, c. 2003 | Terse interface copy. "Results 1 - 8 of about 12", "Cached - Similar pages", "Your search - x - did not match any documents." |
| encyclopedia (Mycopedia) | Wikipedia, c. 2006 | Wikipedia Manual of Style, Neutral point of view, and the avoid-peacock-and-weasel-words guidance of that time. Lowercase tabs (article, discussion, edit this page, history), cleanup templates, signed talk posts. |
| gwern (sidenotes) | long-form personal essay site, 2010s | First-person essay prose with explicit uncertainty. Sherman Kent's and Kesselman's estimative words (certain, highly likely, possible, unlikely, remote). Sidenotes, footnotes, link icons. |
| classifieds (myceliaslist) | classified listings, c. 2000 | Lowercase, terse, abbreviations (ISO, w/, obo), " - " between fields, prices first. |
| desktop (Saprophyte 98) | desktop operating system, 1998 | The 1998 *Microsoft Manual of Style for Technical Publications* conventions: imperative steps ("click Start, click Settings, and then..."), serial comma, dialog-box error phrasing, README.TXT layout at 72 columns. |
| terminal | Unix shell, 1980s–90s | Manual pages (NAME, SYNOPSIS, DESCRIPTION, BUGS) and the GNU Coding Standards error format: "program: object: message", lowercase, no final period. |
| homestead | personal homepage, 1996–1999 | Exclamatory first person, "Welcome to my homepage!!", guestbook and webring furniture, as taught by tutorials such as Joe Burns's *HTML Goodies*. |
| feed (Hyphae) | microblog, 2009 | 140-character updates, "What are you doing?", @replies, starred favorites, "about 2 hours ago from web". |
| graph (network) | scientific figure | A numbered figure caption: what is plotted, what the encodings mean, in one paragraph. |
| fruiting | natural-history field guide, c. 1900 | Plain, measured descriptive prose of the kind in Charles McIlvaine's *One Thousand American Fungi* (1900). |
| ring/ and 404.html | WebRing and web server, late 1990s | "[ Prev | Random | List Sites | Next ]"; Apache-style "Not Found ... was not found on this server." |

Across all views, avoid the habits of machine-written prose: no teaser openings ("here's the thing"), no stacked adjectives, no "not just X but Y", no closing summaries of what was just said.

## Structure

- `assets/core.js` exposes `window.MYC` with the view registry and helpers. See README.md, "Adding a view".
- Each view is `skins/<name>.js` plus `skins/<name>.css`, scoped under `body.skin-<name>`.
- No dependencies, no build step for the browser, no network requests to third parties. Keep it that way.
