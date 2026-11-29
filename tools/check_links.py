#!/usr/bin/env python3
"""Check every address in data/hub.json and record which ones are dead.

Run from the repository root:  python tools/check_links.py [--archive]

Writes data/linkstatus.json. A link is marked dead only after it fails on two
runs in a row, so one bad night at someone else's server does not break it.
The site then sends visitors to the link's Wayback Machine copy instead.

With --archive, it also asks the Wayback Machine to save a fresh copy of each
of this site's own live pages. Standard library only. License: VPL.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HUB = os.path.join(ROOT, "data", "hub.json")
OUT = os.path.join(ROOT, "data", "linkstatus.json")
UA = "myceliation-linkcheck/1.0 (+https://myceliation.github.io/)"
# Codes that mean "the server is there but does not like robots". Not dead.
UNSURE = {401, 403, 405, 406, 429, 451, 999}


def urls(hub):
    out = set()
    for w in hub["works"]:
        for k in ("url", "repo"):
            if w.get(k):
                out.add(w[k])
    for group in ("links", "elsewhere"):
        for l in hub[group]:
            out.add(l["url"])
    for m in hub["ring"]["members"]:
        out.add(m["url"])
    return sorted(out)


def check(url):
    for method in ("HEAD", "GET"):
        req = urllib.request.Request(url, method=method, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                return url, r.status
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (403, 404, 405, 501):
                continue
            return url, e.code
        except Exception:
            if method == "HEAD":
                continue
            return url, 0
    return url, 0


def main():
    with open(HUB, encoding="utf-8") as f:
        hub = json.load(f)
    old = {}
    if os.path.exists(OUT):
        with open(OUT, encoding="utf-8") as f:
            old = json.load(f)
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(check, urls(hub)))
    status = {}
    for url, code in results:
        good = 200 <= code < 400 or code in UNSURE
        fails = 0 if good else old.get(url, {}).get("fails", 0) + 1
        status[url] = {"ok": fails < 2, "code": code, "fails": fails, "checked": now}
        print(("ok  " if good else "FAIL") + " %3s  %s" % (code, url))
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        json.dump(status, f, indent=1, sort_keys=True)
    dead = [u for u, s in status.items() if not s["ok"]]
    print("\n%d checked, %d marked dead" % (len(status), len(dead)))

    if "--archive" in sys.argv:
        base = hub["site"]["url"]
        own = [base, base + "ring/"] + [w["url"] for w in hub["works"]
               if w.get("url") and w["url"].startswith(base) and w["status"] in ("live", "archived")]
        for u in own:
            try:
                req = urllib.request.Request("https://web.archive.org/save/" + u, headers={"User-Agent": UA})
                urllib.request.urlopen(req, timeout=90).close()
                print("archived", u)
            except Exception as e:
                print("archive failed", u, e)
            time.sleep(15)


if __name__ == "__main__":
    main()
