#!/usr/bin/env python3
# Builds wordmark.svg / about-wordmark.svg: "Line" (Inter Bold) + " Browser"
# (Inter Regular, Line green) as outlined paths, so the text looks the same on
# every computer (no font needed, nothing stretched).
# Needs fontTools and the Inter fonts (OFL, https://github.com/rsms/inter).
# Usage: python make-wordmark.py Inter-Bold.ttf Inter-Regular.ttf OUTDIR
import sys
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

bold, regular, out = sys.argv[1], sys.argv[2], sys.argv[3]
SIZE = 80          # font size in SVG units
BASELINE = 78
GREEN = "#39c653"


def run(font_path, text, x):
    font = TTFont(font_path)
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    hmtx = font["hmtx"]
    scale = SIZE / font["head"].unitsPerEm
    paths = []
    for ch in text:
        name = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        # font units are y-up; SVG is y-down
        gs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, BASELINE)))
        d = pen.getCommands()
        if d:
            paths.append(d)
        x += hmtx[name][0] * scale
    return " ".join(paths), x


line_d, x = run(bold, "Line", 0)
browser_d, width = run(regular, " Browser", x)
w = round(width + 2)
h = 100

for name, fill in (("wordmark.svg", "context-fill light-dark(#0b0d0c, #fbfbfe)"),
                   ("about-wordmark.svg", "context-fill")):
    with open(f"{out}/{name}", "w") as f:
        f.write(
            f'<svg xmlns="http://www.w3.org/2000/svg" fill="{fill}" viewBox="0 0 {w} {h}">\n'
            f'  <!-- Line Browser wordmark: Inter (SIL Open Font License), outlined -->\n'
            f'  <path d="{line_d}"/>\n'
            f'  <path fill="{GREEN}" d="{browser_d}"/>\n'
            f'</svg>\n')
print(f"wordmark {w}x{h}")
