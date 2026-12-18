#!/usr/bin/env python3
# Line Browser - replace Firefox's fox ("Kit") illustrations and fox logos with the
# Line square, keeping each picture's viewBox so every layout stays the same.
#   replace-mascots.py FIREFOX_SOURCE_DIR
import os
import re
import struct
import subprocess
import sys

SRC = sys.argv[1]

# Illustrations: every kit-*.svg outside devtools and tests, plus these fox pictures
EXTRA = [
    "browser/themes/shared/sidebar/foxy.svg",
    "browser/themes/shared/sidebar/firefox.svg",
    "browser/themes/shared/privatebrowsing/fox-tail.svg",
    "browser/themes/shared/preferences/fox-ai.svg",
    "browser/themes/shared/fxa/avatar-fox.svg",
    "browser/themes/shared/fxa/avatar-fox-circle.svg",
    "browser/themes/shared/icons/window-firefox.svg",
    "browser/base/content/logos/firefox.svg",
    "browser/base/content/logos/share-firefox.svg",
    "toolkit/components/satchel/megalist/content/icons/cpm-fox-illustration.svg",
]
# Folders where any picture named like a fox/Kit/mascot is replaced
PATTERN_DIRS = [
    "browser/components/aboutwelcome/assets",
    "browser/components/asrouter/content/assets",
    "browser/components/controlcenter/content/assets",
    "browser/extensions/newtab/data/content/assets",
    "browser/components/newtab/data/content/assets",   # Gecko 115
    "browser/themes/shared",
]
PATTERN = re.compile(r"(fox|kit-|mascot)", re.I)
RASTER = (".png", ".gif")
# Background decorations: left empty (the text is drawn on top of them)
BLANK = {"kit-pbw.svg", "fox-tail.svg"}
SKIP_DIRS = {"devtools", "tests", "test", "obj-linebrowser-linux64", "obj-linebrowser-win64", ".git"}

LICENSE = ("<!-- This Source Code Form is subject to the terms of the Mozilla Public\n"
           "   - License, v. 2.0. If a copy of the MPL was not distributed with this\n"
           "   - file, You can obtain one at http://mozilla.org/MPL/2.0/. -->\n")


def viewbox(svg):
    m = re.search(r'<svg\b[^>]*\bviewBox="([^"]+)"', svg, re.S)
    if m:
        v = [float(x) for x in re.split(r"[ ,]+", m.group(1).strip())]
        if len(v) == 4:
            return v
    w = re.search(r'<svg\b[^>]*\bwidth="([\d.]+)', svg, re.S)
    h = re.search(r'<svg\b[^>]*\bheight="([\d.]+)', svg, re.S)
    if w and h:
        return [0, 0, float(w.group(1)), float(h.group(1))]
    return [0, 0, 16, 16]


def svg_size(svg):
    """The width/height of the original: without them a picture shown at its own
    size grows over the whole page (the AI controls page in Settings)."""
    tag = re.search(r"<svg\b[^>]*>", svg, re.S).group(0)
    found = [re.search(r'\s%s="([^"]+)"' % a, tag) for a in ("width", "height")]
    return "".join(' %s="%s"' % (a, m.group(1)) for a, m in zip(("width", "height"), found) if m)


def line_svg(vb, small, size=""):
    x, y, w, h = vb
    side = min(w, h) * (0.94 if small else 0.62)
    lx, ly = x + (w - side) / 2, y + (h - side) / 2
    r = side * 0.09
    dw, dh = side * 0.25, side * 0.05
    dx, dy = lx + (side - dw) / 2, ly + side * 0.66
    halo = ""
    if not small:
        halo = ('  <circle cx="%g" cy="%g" r="%g" fill="#39c653" fill-opacity="0.14"/>\n'
                % (x + w / 2, y + h / 2, min(w, h) * 0.46))
    return (LICENSE +
            '<svg xmlns="http://www.w3.org/2000/svg"' + size + ' viewBox="%g %g %g %g">\n'
            '  <!-- Line Browser (Line Inc.) -->\n%s'
            '  <rect x="%g" y="%g" width="%g" height="%g" rx="%g" fill="#39c653"/>\n'
            '  <rect x="%g" y="%g" width="%g" height="%g" rx="%g" fill="#0b0d0c"/>\n'
            '</svg>\n') % (x, y, w, h, halo, lx, ly, side, side, r, dx, dy, dw, dh, dh / 4)


files = [os.path.join(SRC, f) for f in EXTRA]
for root, dirs, names in os.walk(SRC):
    dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
    files += [os.path.join(root, n) for n in names if n.startswith("kit-") and n.endswith(".svg")]
for d in PATTERN_DIRS:
    for root, dirs, names in os.walk(os.path.join(SRC, d)):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
        files += [os.path.join(root, n) for n in names
                  if PATTERN.search(n) and n.endswith((".svg",) + RASTER)]


def raster_size(path):
    data = open(path, "rb").read(32)
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return struct.unpack(">II", data[16:24])
    if data[:4] == b"GIF8":
        return struct.unpack("<HH", data[6:10])
    return None


def write_raster(path):
    """Draw the Line picture as a PNG of the same pixel size (Gecko reads the
    image type from the data, so a .gif name holding PNG data is fine)."""
    size = raster_size(path)
    if not size:
        print("   (unknown image type, left alone: %s)" % os.path.relpath(path, SRC))
        return False
    w, h = size
    svg = line_svg([0, 0, w, h], max(w, h) <= 32)
    subprocess.run(["rsvg-convert", "-w", str(w), "-h", str(h), "-o", path],
                   input=svg.encode(), check=True)
    return True

done = 0
for path in sorted(set(files)):
    if not os.path.exists(path):
        print("   (not in this Firefox version: %s)" % os.path.relpath(path, SRC))
        continue
    if path.endswith(RASTER):
        done += write_raster(path)
        continue
    svg = open(path, encoding="utf-8").read()
    vb = viewbox(svg)
    if os.path.basename(path) in BLANK:
        out = (LICENSE + '<svg xmlns="http://www.w3.org/2000/svg"' + svg_size(svg) +
               ' viewBox="%g %g %g %g"/>\n' % tuple(vb))
    else:
        small = max(vb[2], vb[3]) <= 32  # an icon, not an illustration
        out = line_svg(vb, small, svg_size(svg))
    open(path, "w", encoding="utf-8").write(out)
    done += 1
print("   %d fox pictures replaced" % done)
