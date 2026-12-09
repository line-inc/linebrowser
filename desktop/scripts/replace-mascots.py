#!/usr/bin/env python3
# Line Browser - replace Firefox's fox ("Kit") illustrations and fox logos with the
# Line square, keeping each picture's viewBox so every layout stays the same.
#   replace-mascots.py FIREFOX_SOURCE_DIR
import os
import re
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


def line_svg(vb, small):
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
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="%g %g %g %g">\n'
            '  <!-- Line Browser (Line Inc.) -->\n%s'
            '  <rect x="%g" y="%g" width="%g" height="%g" rx="%g" fill="#39c653"/>\n'
            '  <rect x="%g" y="%g" width="%g" height="%g" rx="%g" fill="#0b0d0c"/>\n'
            '</svg>\n') % (x, y, w, h, halo, lx, ly, side, side, r, dx, dy, dw, dh, dh / 4)


files = [os.path.join(SRC, f) for f in EXTRA]
for root, dirs, names in os.walk(SRC):
    dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
    files += [os.path.join(root, n) for n in names if n.startswith("kit-") and n.endswith(".svg")]

done = 0
for path in sorted(set(files)):
    if not os.path.exists(path):
        print("   (not in this Firefox version: %s)" % os.path.relpath(path, SRC))
        continue
    svg = open(path, encoding="utf-8").read()
    vb = viewbox(svg)
    if os.path.basename(path) in BLANK:
        out = LICENSE + '<svg xmlns="http://www.w3.org/2000/svg" viewBox="%g %g %g %g"/>\n' % tuple(vb)
    else:
        small = max(vb[2], vb[3]) <= 32  # an icon, not an illustration
        out = line_svg(vb, small)
    open(path, "w", encoding="utf-8").write(out)
    done += 1
print("   %d fox pictures replaced" % done)
