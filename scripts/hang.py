#!/usr/bin/env python3
"""Hangs the bags on the wall of the front page: every one by itself, whole, with nothing behind it but its own shade.

    node scripts/home_pictures.js rail rack       calls this. It has nothing to work on by itself.

There are three sorts, and they stay three sorts:

    drawn          cloth/scene.js says where everything on the bag lies, how high it stands and what color it has. Here a lamp is put
                   above it on the left: folds, shadows, thread. The colors are the ones in cloth/look.js and come out as they went in.
    photographed   the cut-out photograph, brought to the size of the others and into their light (scripts/light.py). Nothing on it is painted.
    paper          a bag that nobody has photographed: the paper it would be cut from, with the lines of its model and its code.

What it writes, each bag 112 of its own units wide (cloth/scene.js: the body is 120 tall):
    pictures/rail/<code>.webp                     588 wide, for the one that is taken off the wall and for the catalog page of 2014
    pictures/rack/<code>-240.avif, -400.avif      for the wall itself, and <code>.webp for a browser that cannot read those

Needs numpy, opencv-python and Pillow 11.3 or later."""
import json
import os
import sys
import zlib
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
RAIL, RACK = os.path.join(ROOT, "pictures", "rail"), os.path.join(ROOT, "pictures", "rack")
WIDE, HIGH = 588, 896                                   # a sheet; that of a photograph with long straps is longer
UNIT = 1.8737 * 2.8                                     # pixels of that to a unit of the bag's own
FOOT, TOP = 141, 4 / 1.8737                             # how far down a drawn bag goes, and where on its sheet it begins
SMALL = (240, 400)                                      # the widths kept for the wall: a phone or a plain screen, and a sharp one
# what lies on top at a point, in the order of cloth/scene.js
CLOTH, BASE, WEB, STRAP, PLATE, PLASTIC, PATCH, PIPING, ZIP, TAB, METAL, FRAME = range(12)
LAMP = np.array([-0.50, -0.70, 0.80]) / np.linalg.norm([-0.50, -0.70, 0.80])      # to the right, down, and out of the wall


def blur(im, by):
    return cv2.GaussianBlur(im, (0, 0), by)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def shifted(im, dx, dy):
    """The picture as seen from (dx, dy) further on, with nothing beyond its edges."""
    h, w = im.shape
    out = np.zeros_like(im)
    x0, x1, y0, y1 = max(0, -dx), min(w, w - dx), max(0, -dy), min(h, h - dy)
    if x1 > x0 and y1 > y0:
        out[y0:y1, x0:x1] = im[y0 + dy:y1 + dy, x0 + dx:x1 + dx]
    return out


def noise(rng, shape, across, down):
    """Slow, soft ups and downs around 0, each about so wide and so tall in pixels."""
    h, w = shape
    grid = rng.standard_normal((int(h / down) + 4, int(w / across) + 4)).astype(np.float32)
    big = cv2.resize(grid, (int(grid.shape[1] * across), int(grid.shape[0] * down)), interpolation=cv2.INTER_CUBIC)
    return big[int(down):int(down) + h, int(across):int(across) + w] / 1.1


def seed(code):
    return np.random.default_rng(zlib.crc32(code.encode()))      # every bag hangs in its own way, and the same way every time


def parts(bag, folder):
    """What cloth/scene.js says of a bag, taken apart by home_pictures.js: dye, height, what it is, and how far inside the front, a side pocket, the body, the loop."""
    read = lambda what: cv2.imread(os.path.join(folder, f"{bag['like']}.{what}.png"))[:, :, ::-1].astype(np.float32)
    dye, high, cover, more = (read(k) for k in ("dye", "high", "cover", "more"))
    inside = lambda im, n: (im[:, :, n] / 255 - 0.5) * 20
    return ((dye / 255) ** 2.2, (high[:, :, 0] + high[:, :, 1] / 255) / 255 * 60 - 20, np.round(high[:, :, 2] / 16).astype(np.uint8),
            cover[:, :, 0] / 255, inside(cover, 1), inside(cover, 2), inside(more, 0), inside(more, 1))


def drawn(bag, folder):
    dye, high, what, solid, front, side, _, _ = parts(bag, folder)
    H, W = high.shape
    u, rng = bag["scale"] * W / 210, seed(bag["code"])
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    x, y = (xx - W / 2) / u, yy / u - TOP

    # No two hang alike: the whole wobbles a little, the rows are not quite level, and the loose ends swing
    calm = smooth(6, 40, y)
    dx = calm * (1.0 * noise(rng, (H, W), 34 * u, 30 * u) + 0.28 * noise(rng, (H, W), 9 * u, 8 * u))
    dy = calm * (0.9 * noise(rng, (H, W), 30 * u, 34 * u) + 0.30 * noise(rng, (H, W), 8 * u, 11 * u))
    lean, end = np.sin(np.deg2rad(rng.uniform(-1.1, 1.1))), np.clip((y - 128) / 32, 0, 1.3) ** 1.7
    dx += y * lean + end * np.where(x < 0, rng.uniform(-3.5, 3.5), rng.uniform(-3.5, 3.5))
    dy -= x * lean
    mx, my = (xx + dx * u).astype(np.float32), (yy + dy * u).astype(np.float32)
    bent = lambda im, how=cv2.INTER_LINEAR, beyond=0: cv2.remap(im, mx, my, how, borderMode=cv2.BORDER_CONSTANT, borderValue=beyond)
    dye, high, solid, front, side, what = bent(dye), bent(high), bent(solid), bent(front, beyond=-10.0), bent(side, beyond=-10.0), bent(what, cv2.INTER_NEAREST)
    x, y = x + dx, y + dy
    is_ = lambda *kinds: np.isin(what, kinds).astype(np.float32)

    # How high everything stands: what the drawing says, on a bag with something in it, with folds in its cloth. Cloth between two rows of
    # webbing sags in long soft folds, a little aslant, and here and there one has set. Webbing follows only the slow ones
    there = (solid > 0.5).astype(np.uint8)
    body = there.copy()
    body[(y < 20) | (y > 143)] = 0
    full = 13 * (1 - np.exp(-blur(cv2.distanceTransform(body, cv2.DIST_L2, 5) / u, 1.2 * u) / 10)) + 5.5 * np.exp(-((x / 27) ** 2 + ((y - 92) / 40) ** 2))
    cloth, stiff = blur(is_(CLOTH, ZIP), 0.6 * u) * there, blur(is_(PATCH, PLATE, PLASTIC, FRAME), 0.8 * u)
    slope = np.tan(np.deg2rad(rng.uniform(8, 20) * rng.choice([-1, 1])))
    aslant = lambda im: cv2.warpAffine(im, np.float32([[1, 0, 0], [-slope, 1, slope * W / 2]]), (W, H), borderMode=cv2.BORDER_REFLECT)
    slow, fold, fine = noise(rng, (H, W), 19 * u, 8.5 * u), aslant(noise(rng, (H, W), 10 * u, 3.1 * u)), aslant(noise(rng, (H, W), 5.5 * u, 1.7 * u))
    ridge = np.clip(1 - np.abs(aslant(noise(rng, (H, W), 15 * u, 5.5 * u))) / 0.30, 0, 1) ** 2 * np.clip(slow + 0.2, 0, 1)
    folds = (1 - stiff) * (slow * (0.35 + 0.65 * cloth) + (0.42 * fold + 0.13 * fine + 0.38 * ridge) * cloth ** 2)
    high = blur((high * there + (full + folds) * body).astype(np.float32), 0.09 * u)

    gx, gy = (cv2.Sobel(high, cv2.CV_32F, *d, ksize=3) / 8 * u * 0.8 for d in ((1, 0), (0, 1)))
    k = np.sqrt(1 + gx ** 2 + gy ** 2)
    nx, ny, nz = -gx / k, -gy / k, 1 / k
    lit = np.clip(nx * LAMP[0] + ny * LAMP[1] + nz * LAMP[2], 0, None) / LAMP[2]

    # Shadows: from every point towards the lamp, does anything stand in the way? The further off it is, the softer its shadow
    half, uh, along = cv2.resize(high, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA), u / 2, np.hypot(*LAMP[:2])
    shade = np.zeros_like(half)
    for i in range(1, 46):
        step, far = 1.25 * i, 1.25 * i / uh
        above = shifted(half, round(LAMP[0] / along * step), round(LAMP[1] / along * step)) - half - far * LAMP[2] / along
        shade = np.maximum(shade, np.clip(above / (0.22 + 0.13 * far), 0, 1) * (1 - smooth(5.5, 9.5, far)))
    shade = cv2.resize(blur(shade, 0.1 * uh + 0.5), (W, H), interpolation=cv2.INTER_LINEAR)
    # And less light from the room wherever things stand close
    close = np.zeros((H, W), np.float32)
    for size, weight in ((0.35, 0.55), (0.9, 0.75), (2.2, 0.85), (5.5, 0.55)):
        q = max(1, int(size * u / 3))
        round_ = cv2.resize(blur(cv2.resize(high, (W // q, H // q), interpolation=cv2.INTER_AREA), size * u / q), (W, H), interpolation=cv2.INTER_LINEAR)
        close += weight * np.clip((round_ - high) / (size * 1.25), 0, 1.6)
    room = np.exp(-1.15 * close)

    # Thread, as fine as it is at this size and never in step with the pixels: a pattern would shimmer when the picture is made smaller
    grain = lambda sx, sy: (lambda g: g / g.std())(cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy))
    thread = np.where(np.isin(what, (WEB, STRAP)), grain(3.2, 0.62) * 0.8 + (grain(1.1, 0.36) + grain(0.36, 1.1)) * 0.18, (grain(1.1, 0.36) + grain(0.36, 1.1)) * 0.5)
    bright = dye @ np.array([0.21, 0.72, 0.07], np.float32)
    base = dye * np.exp(0.17 * thread * (1 - 0.8 * is_(PLASTIC, METAL, PATCH, PLATE)) * (1 - 0.6 * np.clip(bright, 0, 1)))[..., None]

    gloss, tight = np.full((H, W), 0.36, np.float32), np.full((H, W), 14.0, np.float32)
    for kind, g, t in ((PLASTIC, 1.25, 38), (METAL, 2.4, 26), (PLATE, 0.95, 16), (PATCH, 0.6, 18), (WEB, 0.42, 12), (STRAP, 0.42, 12), (TAB, 0.42, 12)):
        gloss[what == kind], tight[what == kind] = g, t
    between = (LAMP + [0, 0, 1]) / np.linalg.norm(LAMP + [0, 0, 1])
    shine = np.clip(nx * between[0] + ny * between[1] + nz * between[2], 0, 1) ** tight * gloss * (1 - 0.85 * shade)
    coat = 0.28 / (1 + 8 * bright)                      # what nylon throws back of the lamp itself, on top of its dye: black nylon shows its folds by that alone
    around = np.array([0.97, 1.0, 1.05], np.float32) * (0.47 * room * (0.82 + 0.18 * np.clip(-ny * 1.6, -1, 1)))[..., None]
    lamp = np.array([1.04, 1.0, 0.94], np.float32) * (0.87 * lit * (1 - 0.92 * shade) * (0.55 + 0.45 * room))[..., None]
    c = base * (around + lamp) + (base * 1.1 + coat[..., None]) * (0.62 * shine)[..., None]
    c = c * (1.05 - 0.22 * smooth(20, 150, y))[..., None] + (0.045 * (1 - nz) ** 3 * np.clip(-(nx * 0.5 + ny * 0.7), 0, 1))[..., None]
    c = np.clip(c / (1 + 0.13 * c.max(axis=2, keepdims=True)), 0, None)
    return cv2.resize(np.dstack([c * solid[..., None], solid]), (WIDE, HIGH), interpolation=cv2.INTER_AREA)


def photographed(bag, _):
    """The photograph, as tall as the drawn ones from the handle to its foot. Its loose straps hang as far as they do."""
    im = cv2.imread(bag["photo"], cv2.IMREAD_UNCHANGED)[:, :, [2, 1, 0, 3]].astype(np.float32) / 255
    h, w = im.shape[:2]
    a = im[:, :, 3]
    c = np.dstack([im[:, :, :3] ** 2.2 * a[..., None], a])
    low = int(np.nonzero((a > 0.15).any(axis=1))[0].max()) + 1
    k = FOOT * UNIT / (bag["reach"][0] / 150 * h)
    high = max(HIGH, round(TOP * UNIT + low * k + 26))
    fit = np.float32([[k, 0, WIDE / 2 - w / 2 * k], [0, k, TOP * UNIT]])
    if k < 1:                                           # brought down evenly first, or fine cloth shimmers
        c = blur(c, max(0.01, 0.42 * np.sqrt(1 / k ** 2 - 1)))
    return np.clip(cv2.warpAffine(c, fit, (WIDE, high), flags=cv2.INTER_CUBIC), 0, 1)


def dashes(line, on, off):
    """A closed line in pieces, each so long, with gaps between them."""
    line = np.vstack([line, line[:1]]).astype(np.float64)
    far = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
    n = max(1, round(far[-1] / (on + off)))
    each = far[-1] / n
    for i in range(n):
        at = np.linspace(i * each, i * each + each * on / (on + off), 12)
        yield np.stack([np.interp(at, far, line[:, 0]), np.interp(at, far, line[:, 1])], 1)


def paper(bag, folder):
    """The sheet for one that nobody has photographed. Its model is known, so its lines are; its color is not, so it has none."""
    _, _, what, _, front, side, body, _ = parts(bag, folder)
    H, W = what.shape
    u, rng = bag["scale"] * W / 210, seed(bag["code"])
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    x, y = (xx - W / 2) / u, yy / u - TOP
    tab = 6 - np.maximum(np.maximum(np.abs(x) - 5.4, 0) ** 2 + np.maximum(9 - y, 0) ** 2, 0) ** 0.5      # where the handle would be, a tab with a hole in it
    into = np.maximum(np.maximum(body, side), np.where(y < 26, tab, -10))
    into = np.minimum(into, np.where(y < 20, np.hypot(x, y - 9.5) - 2.3, 10))
    into = cv2.GaussianBlur(into.astype(np.float32), (0, 0), 0.5 * u)
    solid = np.clip(0.5 + into * u, 0, 1)

    # what is printed on it: the front, the rows and the board straps of its model, the side pockets
    S = 8                                               # cv2 draws lines to an eighth of a pixel
    ink = np.zeros((H, W), np.uint8)
    lines = lambda mask, wide, level: cv2.polylines(ink, [np.round(c * S / 1).astype(np.int32) for c in cv2.findContours((mask > 0).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0] if len(c) > 3 * u], True, level, max(1, round(wide * u)), cv2.LINE_AA, 3)
    lines(np.isin(what, (WEB,)) * (front > 1.7), 0.22, 105)
    lines(np.isin(what, (WEB,)) * (side > 0.8) * (front < 0), 0.22, 105)
    lines(front, 0.36, 175)
    lines((side > 0) * (front < 0), 0.3, 150)
    for band in (slice(int((45 + TOP) * u), int((70 + TOP) * u)), slice(int((99 + TOP) * u), int((122 + TOP) * u))):      # each board strap, whole
        only = np.zeros((H, W), np.uint8)
        only[band] = (np.isin(what, (STRAP, PLATE, PLASTIC, PATCH, FRAME, TAB)) * (front > 1.7))[band]
        lines(cv2.morphologyEx(only, cv2.MORPH_CLOSE, np.ones((max(3, int(u * 1.2)),) * 2, np.uint8)), 0.36, 175)
    seam = cv2.findContours((into > 1.9).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]
    for piece in dashes(max(seam, key=len)[:, 0, :], 1.9 * u, 1.3 * u):
        cv2.polylines(ink, [np.round(piece * S).astype(np.int32)], False, 215, max(1, round(0.42 * u)), cv2.LINE_AA, 3)
    ink = ink.astype(np.float32) / 255
    text = cv2.imread(os.path.join(folder, f"{bag['code']}.text.png"), cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255      # its code, set by the browser in the letters of the labels
    ink = np.maximum(ink * (1 - np.clip(blur(text, 0.7 * u) * 5, 0, 1)), text * 0.92)

    # paper that was folded in four and hangs a little hollow
    bend = noise(rng, (H, W), 40 * u, 46 * u) * 1.5
    down, across = 74 + rng.uniform(-5, 5), rng.uniform(-3, 3)
    tone = 1 + 0.022 * np.sign(x - across) * np.sign(down - y) + 0.03 * np.tanh(cv2.Sobel(bend, cv2.CV_32F, 1, 0, ksize=3) / 8 * u * 3)
    for d, w in ((x - across, 0.5), (y - down, 0.5)):
        tone += 0.05 * np.exp(-((d + 0.35) / w) ** 2) - 0.075 * np.exp(-((d - 0.35) / w) ** 2)
    tone *= 1.02 - 0.09 * smooth(10, 150, y) + 0.006 * rng.standard_normal((H, W)).astype(np.float32)
    tone -= 0.10 * np.exp(-np.clip(into, 0, None) / 0.35)      # its cut edge
    sheet = (np.array([0xf4, 0xf1, 0xe8], np.float32) / 255 * tone[..., None]) * (1 - ink[..., None]) + np.array([0x1b, 0x1b, 0x1a], np.float32) / 255 * ink[..., None]
    c = np.clip(sheet, 0, 1) ** 2.2
    return cv2.resize(np.dstack([c * solid[..., None], solid]).astype(np.float32), (WIDE, HIGH), interpolation=cv2.INTER_AREA)


def shaded(rgba, layers):
    """The bag and the shade round it as one picture: 8 bits, as a browser lays one over the other. layers: how soft, how far right and down, how dark; in units."""
    a = np.clip(rgba[:, :, 3], 0, 1)
    pad = 60                                            # room for what is cut off at the edges of the sheet
    big = cv2.copyMakeBorder(a, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=0)
    light = np.ones_like(big)
    for soft, right, down, dark in layers:
        light *= 1 - dark * shifted(blur(big, soft * UNIT), -round(right * UNIT), -round(down * UNIT))
    h, w = a.shape
    s = 1 - light[pad:-pad, pad:-pad]
    edge = np.minimum(np.minimum(*np.meshgrid(np.minimum(np.arange(w), np.arange(w)[::-1]), np.arange(h)[::-1])), 26) / 26      # and it ends before the sheet does
    s = s * edge * (1 - a)
    all_ = a + s
    c = np.clip(rgba[:, :, :3] / np.maximum(a, 1e-4)[..., None], 0, 1) ** (1 / 2.2) * a[..., None] / np.maximum(all_, 1e-4)[..., None]
    return np.dstack([c, all_]).astype(np.float32)


def eight(im):
    im = np.clip(im, 0, 1)
    im[im[:, :, 3] < 0.004] = 0
    return Image.fromarray((im * 255 + 0.5).astype(np.uint8), "RGBA")


def smaller(im, wide):
    """To another width, the clear parts counting for nothing."""
    size = (wide, round(im.shape[0] * wide / im.shape[1]))
    p = cv2.resize(np.dstack([im[:, :, :3] * im[:, :, 3:], im[:, :, 3]]), size, interpolation=cv2.INTER_AREA)
    crisp = p + 0.35 * (p - blur(p, 0.8))               # what is made smaller gets a little soft
    a = np.clip(p[:, :, 3:], 0, 1)
    return np.dstack([np.clip(crisp[:, :, :3] / np.maximum(a, 1e-4), 0, 1), a])


NEAR = ((0.9, 0.1, 0.5, 0.42), (3.0, 0.3, 1.8, 0.34), (7.5, 2.4, 6.5, 0.17))            # on the wall: on the next bag, round it, and on the wall itself
AWAY = ((1.4, 0.5, 1.2, 0.30), (6.0, 2.4, 6.5, 0.34), (9.0, 3.0, 9.0, 0.16))            # taken off it


def hang(job):
    bag, folder = job
    cv2.setNumThreads(1)
    im = {"drawn": drawn, "photo": photographed, "paper": paper}[bag["sort"]](bag, folder)
    code = bag["code"]
    eight(shaded(im, AWAY)).save(os.path.join(RAIL, f"{code}.webp"), quality=84, alpha_quality=100, method=4)
    on_wall = shaded(im, NEAR)
    for wide in SMALL:
        eight(smaller(on_wall, wide)).save(os.path.join(RACK, f"{code}-{wide}.avif"), quality=47, speed=4)
    eight(smaller(on_wall, SMALL[0])).save(os.path.join(RACK, f"{code}.webp"), quality=78, alpha_quality=80, method=4)
    return code


def main(folder):
    with open(os.path.join(folder, "bags.json"), encoding="utf-8") as fh:
        bags = json.load(fh)
    os.makedirs(RAIL, exist_ok=True)
    os.makedirs(RACK, exist_ok=True)
    with ProcessPoolExecutor() as pool:
        for n, code in enumerate(pool.map(hang, [(b, folder) for b in bags]), 1):
            print(f"\r{n} of {len(bags)}: {code}   ", end="", flush=True)
    print()


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
