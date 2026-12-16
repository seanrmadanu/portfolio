#!/usr/bin/env python3
"""Turn anything dropped into assets/img/ into web-sized WebP.

Drop a screenshot into assets/img/projects/<slug>/ and run:

    python3 tools/optimise.py

It resizes the long edge to 1200px and re-encodes as WebP, then removes the
original. Running it twice is harmless -- WebP files are skipped.

The 18 trail photographs went 11.96 MB -> 2.07 MB through this, an 83% cut
with no visible loss at the sizes the site actually displays.
"""
import os, subprocess, sys

ROOT = os.path.join(os.path.dirname(__file__), "..", "assets", "img")
MAX, Q = 1200, 78
SKIP = {"favicons"}                      # icons are already sized
KEEP = {"og.jpg"}                        # scrapers want jpeg/png, not webp


def dims(path):
    out = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", path],
                         capture_output=True, text=True).stdout
    w = h = 0
    for line in out.splitlines():
        if "pixelWidth" in line:
            w = int(line.split(":")[1])
        if "pixelHeight" in line:
            h = int(line.split(":")[1])
    return w, h


def main():
    before = after = 0
    n = 0
    for dirpath, dirnames, files in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP]
        for fn in sorted(files):
            if fn.startswith(".") or fn in KEEP:
                continue
            if os.path.splitext(fn)[1].lower() not in (".jpg", ".jpeg", ".png", ".tif", ".tiff"):
                continue
            src = os.path.join(dirpath, fn)
            w, h = dims(src)
            if not w:
                print("  skipped (unreadable):", fn)
                continue
            rw, rh = (MAX, 0) if w >= h else (0, MAX)
            if max(w, h) <= MAX:
                rw, rh = (w, 0) if w >= h else (0, h)
            dst = os.path.join(dirpath, os.path.splitext(fn)[0] + ".webp")
            b = os.path.getsize(src)
            subprocess.run(["cwebp", "-quiet", "-q", str(Q), "-m", "6",
                            "-resize", str(rw), str(rh), src, "-o", dst], check=True)
            a = os.path.getsize(dst)
            os.remove(src)
            before += b; after += a; n += 1
            print("  %-52s %6.0f -> %5.0f KB" % (fn[:52], b / 1024, a / 1024))
    if not n:
        print("nothing to do -- everything is already WebP")
        return
    print("\n%d images  %.2f MB -> %.2f MB  (%.0f%% smaller)"
          % (n, before / 1048576, after / 1048576, 100 - after / before * 100))


if __name__ == "__main__":
    if subprocess.run(["which", "cwebp"], capture_output=True).returncode:
        sys.exit("cwebp not found -- brew install webp")
    main()
