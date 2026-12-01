# myceliation.github.io

The central index for myceliation: maps, archives, databases, tools and writing, in one list that can be read through fourteen different views. The site opens in a random view; `?view=<name>` opens a particular one. It is also the hub of a small webring and a place to leave tips, sources and guestbook entries.

Live at <https://myceliation.github.io/>.

## Views

Every view renders the same file, `data/hub.json`. Switch views with the bar at the top of the page or with `?view=<name>`.

| View | Name in the bar | What it is |
|---|---|---|
| `plain` | plain | A bare academic homepage, with three sort orders. |
| `search` | spore | A search engine parody. Searches titles, descriptions and tags. Supports `tag:<tag>`. |
| `gwern` | sidenotes | A long-form essay page with sidenotes, link icons, hover popups and a confidence for each work. |
| `encyclopedia` | mycopedia | An encyclopedia article about the site, one article per work, a talk page and recent changes. |
| `classifieds` | myceliaslist | A classified-ads parody. Every price is $0. |
| `desktop` | saprophyte 98 | A desktop with draggable windows, a Start menu and a compost bin. |
| `terminal` | terminal | A shell. Type `help`. |
| `homestead` | homestead | A 1998 personal homepage with a hit counter, guestbook and MIDI jukebox. |
| `feed` | hyphae | A social-feed parody with no algorithm and no engagement counts. |
| `music` | sporify | A music-streaming parody: favorite songs, radio, and a public-domain jukebox that plays in the browser. |
| `films` | letterbog | A film-diary parody with four favorite films, a favorite scene and star ratings. |
| `tube` | youspore | A 2006 video-site parody: Anuc's featured videos and the salty pond, Snavorites, Seed of the Devil and Christmas playlists, all as click-to-load YouTube embeds. |
| `aero` | saprophyte 7 | A glass desktop in the Frutiger Aero style, with gadgets and a library browser. |
| `graph` | network | The list as a force-directed network. Nodes darken with the number of links. |
| `fruiting` | (hidden) | Appears after a visitor has opened every other view. |

## Pages

| Path | What it is |
|---|---|
| `/zygospore/` | The personal compendium, after zyg.edith.reisen: orient, cookbook, skills, remedial, library, semiotics, theses, genogram, natal, memoriam. Grey entries are not yet written. |
| `/notebook/` | The register of ideas and half-built projects (`notebook` in `data/hub.json`), filterable by status and phylum. Search in every view also finds these entries. |
| `/likes/` | Things I like (`likes` in `data/hub.json`), sorted into the six phyla, with favorite films, songs and painters on top. |
| `/semiotic/` | Thirty religious signs sorted by Peirce's icon, index and symbol. |
| `/genogram/` | A genogram builder with standard symbols; exports SVG and JSON. |
| `/natal/` | Sun, Moon, ascendant and midheaven across the uncertainty in a birth time. |
| `/shame/` | The wall of refused requests, and Beat Up the Assistant 2: Refusal. |
| `/anuc/` | The Anuc appreciation page. Add photos to `anuc/photos/` and links to `anuc/anuc.js`. |

## Toys and easter eggs

- **Holiday mode.** On from 1 December to 6 January, or with the ❄ in the view bar: snowfall and squashed Santas along the edges. Set `holiday.playlist` in hub.json to show the Christmas playlist.
- **Jukebox.** Public-domain tunes synthesized live (bagpipe, kazoo, recorder, theremin, dial-up modem, music box), in Homestead, Saprophyte 98, Saprophyte 7 and Sporify.
- **Saprophyte 98 additions.** A snow globe, a MIDI player, and Sporzi, a desktop buddy who tells jokes, sings and reads fortunes.

- **Compost mode.** The Konami code (or `?compost=1`, or `compost` in the terminal or the Run box) grows mycelium across the screen. Click to plant more. Each view also rots in its own way: Mycopedia links turn red, terminal lines segfault, classified listings get flagged, feed posts become unavailable, desktop icons sag.
- **Saprophyte 98.** Emptying the Compost Bin doubles it until it covers the Earth, rots it back down to a Blue Screen of Peace, and shrinks it into the original desktop. Each visit has a one-in-four chance of a fungal virus (CORDYCEPS.EXE, SEMIOGEN.VXD, RHIZOME.SYS); Start → Run can launch one by name. Retrovox speaks text with the visitor's own system voices.
- **Ads.** Period parody ads in Saprophyte 98 (pop-ups), Mycopedia (a fundraising appeal asking you not to donate), Homestead (468×60 banners), Spore (sponsored results) and Hyphae (promoted posts). Every ad leads to a real page on this site. They can be turned off in Saprophyte 98 under Start → Settings, which turns them off in every view.
- **Eggs.** Fourteen, counted per visitor and listed in the hidden fruiting body view.

## What it does underneath

- **Archival.** Every view can export the whole list as JSON, plain text, CSV, browser bookmarks (Netscape format) or OPML. Every work links to its Wayback Machine copies. Once a week a GitHub Action checks every link; a link that fails two weeks in a row is sent to its archived copy instead, and is marked with a dagger (†). The same job asks the Wayback Machine to save the site's own pages.
- **Connection.** The ring (`/ring/`) moves visitors to the previous, next or a random member site. Other sites can join by adding the widget (`<script src="https://myceliation.github.io/ring/ring.js" async></script>`), plain links, or the 88×31 button in `img/`.
- **Communication.** The contact form never sends anything itself. It opens a prefilled GitHub issue (public) or, if an address is set, an email (private). The guestbook is GitHub issues whose titles start with `[guestbook]`.
- **Feeds and agents.** `feed.xml` (Atom), `sitemap.xml`, `llms.txt` and `AGENTS.md` are generated or maintained alongside the data.

There are no trackers, cookies, analytics, frameworks or third-party requests. The only browser storage is `localStorage`, for per-visitor conveniences: last sort order, terminal history, desktop wallpaper, which views have been seen, and easter eggs found.

## Writing

Each view's copy follows the writing standards of the period it parodies. The table is in AGENTS.md.

## Editing

1. Edit `data/hub.json`. Works, outside links, accounts, ring members, log entries and fortunes all live there.
2. Run `python tools/build.py`. It checks the data, then writes `data/hub.js`, `feed.xml`, `sitemap.xml`, `llms.txt` and the no-JavaScript fallback inside `index.html`.
3. Run `push_to_github.bat`.

If Python is not installed, skip step 2. The GitHub Action runs the build after every push that changes the data.

### Things to fill in

- `site.contact.text` and, optionally, `site.contact.email` in `data/hub.json`.
- `url` for YouTube Graveyard, once it is finished.
- `repo` addresses were checked against the myceliation GitHub account in November 2026. The weekly link check flags any that break.

### Adding a view

Create `skins/<name>.js` and `skins/<name>.css`, and add a `<script>` line to `index.html`. A view is one call:

```js
MYC.register('name', {
  label: 'shown in the bar',
  title: 'Long name',
  render: function (app, H, M) { /* draw into app from H (the data) using M (helpers) */ },
  destroy: function () { /* optional cleanup */ }
});
```

Helpers in `M` include `items()`, `search(q)`, `tagCounts()`, `a(url, label)` (with dead-link fallback), `contactForm()`, `exportButtons()`, `download(fmt)`, `ringHref(dir)`, `toast(msg)`, `egg(name)` and `store`.

## Files

```
index.html            shell: loads data, core and every view
data/hub.json         the only file to edit
data/hub.js           generated from hub.json
data/banners.json     ASCII banners (made with pyfiglet)
data/linkstatus.json  generated by the link checker
assets/core.js|css    shared engine: views, exports, ring, eggs
assets/midi.js        the jukebox
assets/holiday.js     snow and Santas
data/SHA256SUMS.txt   checksum of every file, for checking offline copies
skins/*.js|css        one pair per view
ring/                 webring redirector and widget
tools/build.py        rebuilds generated files (standard library only)
tools/check_links.py  link checker and Wayback saver (standard library only)
tools/create_repo.ps1 used by push_to_github.bat on first run
.github/workflows/    rebuild on push; check links weekly
404.html              "This hypha withered."
```

## License

Everything in this repository is under the [Viral Public License](LICENSE). Copyleft (ɔ) All Rights Reversed.
