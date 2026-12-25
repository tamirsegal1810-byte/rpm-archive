#!/usr/bin/env python3
"""Weaves the letters of the headings into fonts/rpm-webbing.woff2.

FN4765-010 has the word JAPAN woven into a row of its webbing. A loom cannot draw a curve: it lays one row of thread over the
other, and every slope turns into steps. Here the same is done to the archive's own letters. Archivo, at its narrowest and
nearly at its heaviest, is cut into rows, 22 to the height of a capital, and each row is laid out again as threads with round
ends, every second row half a step to the side.

    python3 scripts/weave_letters.py        needs fontTools and brotli (pip install fonttools brotli); nothing else here does

The letters are capitals, figures and the marks a heading may need. The result is a font like any other, so a heading set in it
is still text: it can be read out, searched, copied and broken wherever the line asks for it. It is made from Archivo and stays
under the same license, fonts/OFL-Archivo.txt.
"""
import os

from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,?!'’-–&/“”"
WEIGHT, WIDTH = 830, 62
ROWS, STEP, ROUND = 22, 0.8, 0.4                            # rows to a capital; a step along the row and the round of its end, in rows


def edges(pen, start=None, at=None):
    """The outline of a letter as short straight pieces."""
    out = []
    for op, a in pen.value:
        if op == "moveTo":
            at = start = a[0]
        elif op == "lineTo":
            out.append((at, a[0]))
            at = a[0]
        elif op == "qCurveTo":
            *bends, end = a
            for i, b in enumerate(bends):
                to = end if i == len(bends) - 1 else ((b[0] + bends[i + 1][0]) / 2, (b[1] + bends[i + 1][1]) / 2)
                was, p = at, at
                for k in range(1, 17):
                    t = k / 16
                    q = tuple((1 - t) ** 2 * was[c] + 2 * t * (1 - t) * b[c] + t * t * to[c] for c in (0, 1))
                    out.append((p, q))
                    p = q
                at = to
        elif at != start:
            out.append((at, start))
    return out


def threads(pieces, y):
    """Where a row at this height runs through the letter: from where to where."""
    hits = sorted((x0 + (y - y0) * (x1 - x0) / (y1 - y0), 1 if y1 > y0 else -1) for (x0, y0), (x1, y1) in pieces if min(y0, y1) <= y < max(y0, y1))
    runs, inside = [], 0
    for x, way in hits:
        if not inside:
            left = x
        inside += way
        if not inside and x - left > 1:
            runs.append((left, x))
    return runs


def thread(pen, a, b, y0, y1, r):
    p = lambda x, y: (round(x), round(y))
    pen.moveTo(p(a + r, y0)); pen.lineTo(p(b - r, y0)); pen.qCurveTo(p(b, y0), p(b, y0 + r)); pen.lineTo(p(b, y1 - r)); pen.qCurveTo(p(b, y1), p(b - r, y1))
    pen.lineTo(p(a + r, y1)); pen.qCurveTo(p(a, y1), p(a, y1 - r)); pen.lineTo(p(a, y0 + r)); pen.qCurveTo(p(a, y0), p(a + r, y0)); pen.closePath()


def main():
    font = instancer.instantiateVariableFont(TTFont(os.path.join(ROOT, "fonts", "archivo.woff2")), {"wght": WEIGHT, "wdth": WIDTH})
    shapes, names = font.getGlyphSet(), font.getBestCmap()
    box = BoundsPen(shapes)
    shapes[names[ord("H")]].draw(box)
    row = box.bounds[3] / ROWS
    step = row * STEP
    woven = {}
    for ch in LETTERS:
        ink, out = DecomposingRecordingPen(shapes), TTGlyphPen(None)
        shapes[names[ord(ch)]].draw(ink)
        pieces = edges(ink)
        ys = [p[1] for piece in pieces for p in piece] or [0]
        for n in range(int(min(ys) // row) - 1, int(max(ys) // row) + 2):
            aside = n % 2 * step / 2
            for a, b in threads(pieces, (n + 0.5) * row):
                a, b = (round((x - aside) / step) * step + aside for x in (a, b))
                if b - a >= step * 0.9:
                    thread(out, a, b, (n - 0.04) * row, (n + 1.04) * row, min(row * ROUND, (b - a) / 2))
        woven[names[ord(ch)]] = out.glyph()
    keep = subset.Options()
    keep.layout_features, keep.hinting = ["kern"], False
    cut = subset.Subsetter(keep)
    cut.populate(text=LETTERS)
    cut.subset(font)
    for name, glyph in woven.items():
        font["glyf"][name] = glyph
        glyph.recalcBounds(font["glyf"])
        font["hmtx"][name] = (font["hmtx"][name][0], getattr(glyph, "xMin", 0) if glyph.numberOfContours else 0)
    for table in ("gasp", "prep", "fpgm", "cvt ", "STAT", "MVAR", "HVAR", "avar"):
        if table in font:
            del font[table]
    for record in font["name"].names:
        if record.nameID in (1, 3, 4, 6, 16):
            record.string = "RPMWebbing" if record.nameID == 6 else "RPM Webbing"
    font.flavor = "woff2"
    path = os.path.join(ROOT, "fonts", "rpm-webbing.woff2")
    font.save(path)
    print(f"fonts/rpm-webbing.woff2: {len(LETTERS)} letters, {os.path.getsize(path)} bytes")


if __name__ == "__main__":
    main()
