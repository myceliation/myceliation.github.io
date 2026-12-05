"""Make the black background of animated GIFs transparent.

Usage: python tools/gif_clear_black.py ORIGINALS_DIR [--dry]

For every img/gifs/<set>/*.gif whose border is mostly black, each frame is flood-filled from the
edges: near-black pixels connected to the edge become transparent. Black inside a figure (eyes,
outlines) is kept. The untouched original is copied to ORIGINALS_DIR/<set>/ first, and a file that
already has an original there is skipped, so the script is safe to run twice.
Run python tools/build.py afterwards to refresh the index and SHA256SUMS.
"""
import os, shutil, sys
from collections import deque
from PIL import Image, ImageSequence

LIMIT = 24        # a pixel is "black" if R, G and B are all at or below this
BORDER_SHARE = .6  # a GIF is processed if at least this share of its border is black


def is_black(px):
    return px[3] > 0 and px[0] <= LIMIT and px[1] <= LIMIT and px[2] <= LIMIT


def border_share(im):
    w, h = im.size
    px = im.load()
    pts = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + \
          [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
    return sum(1 for p in pts if is_black(px[p])) / len(pts)


def clear(frame):
    w, h = frame.size
    px = frame.load()
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        i = y * w + x
        if seen[i]:
            continue
        seen[i] = 1
        p = px[x, y]
        if not (p[3] == 0 or is_black(p)):
            continue
        px[x, y] = (0, 0, 0, 0)
        if x > 0: q.append((x - 1, y))
        if x < w - 1: q.append((x + 1, y))
        if y > 0: q.append((x, y - 1))
        if y < h - 1: q.append((x, y + 1))
    return frame


def process(path):
    src = Image.open(path)
    frames, durs = [], []
    for fr in ImageSequence.Iterator(src):
        frames.append(fr.convert("RGBA"))
        durs.append(fr.info.get("duration", src.info.get("duration", 100)))
    if border_share(frames[0]) < BORDER_SHARE:
        return False
    loop = src.info.get("loop", 0)
    src.close()
    out = [clear(f.copy()) for f in frames]
    out[0].save(path, save_all=True, append_images=out[1:], duration=durs, loop=loop,
                disposal=2, optimize=False)
    return True


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    keep, dry = sys.argv[1], "--dry" in sys.argv
    root = os.path.join(os.path.dirname(__file__), "..", "img", "gifs")
    done = 0
    for s in sorted(os.listdir(root)):
        d = os.path.join(root, s)
        if not os.path.isdir(d):
            continue
        for name in sorted(os.listdir(d)):
            if not name.lower().endswith(".gif"):
                continue
            path = os.path.join(d, name)
            orig = os.path.join(keep, s, name)
            if os.path.exists(orig):
                continue
            with Image.open(path) as im:
                share = border_share(im.convert("RGBA"))
            if share < BORDER_SHARE:
                continue
            print("%-28s border %.0f%% black" % (s + "/" + name, share * 100))
            if dry:
                continue
            os.makedirs(os.path.dirname(orig), exist_ok=True)
            shutil.copy2(path, orig)
            if process(path):
                done += 1
    print("processed", done)


if __name__ == "__main__":
    main()
