#!/usr/bin/env python3
"""Puts the photographs of the front page into one light.

    node scripts/home_pictures.js photos rail        calls this, with what the table LIGHT there says of each photograph

The bags were photographed in different rooms: under a yellow lamp, beside a red door, on a sofa. Side by side on one page that shows
more than the bags do. So for this page their light is evened out, and only that: the same few numbers for all of a photograph, or a
change so slow that it has no edge anywhere. Nothing is painted, removed or added, and no part of a picture gets another color of its
own: creases, lint, scuffs and wear stay as they are. The photographs themselves, and every bag's own page, stay as the camera saw them.

What can be asked for:
    same    [[x, y], ...] places in the photograph where one and the same thing shows: a white label, a flag, the two straps of one color
    color   what color that thing has. Where the camera saw another, the lamp was to blame, and the light there is corrected by as much
    even    [color, light, how far]: how much of the slow changes across the bag is taken back, 0 to 1, and over how many pixels they are slow
    cloth   the color of its cloth, if that is known: black nylon is black, whatever the lamp made of it. The slow changes then end there, and
            only what is about as dark as that cloth (under `under`, 0 to 255) is asked and changed. Black nylon mirrors the room, a red door
            and all; the flag, the print and the letters beside it do not, and stay as they are
    stops   lighter or darker, as on a camera
    black   what the camera gave as black though it was not (0 to 255): haze
    curve   more or less contrast around the middle of the picture, 1 leaves it
    dye     more or less color, 1 leaves it

Needs numpy, opencv-python and Pillow."""
import json
import sys
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np
from PIL import Image

LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)
to_light = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4).astype(np.float32)
to_screen = lambda v: np.where(v <= 0.0031308, v * 12.92, 1.055 * np.clip(v, 0, None) ** (1 / 2.4) - 0.055)


def slow(im, weight, far):
    """What is left of a picture when only its slow changes are kept, counted where there is a bag. Worked out small, because it is soft anyway."""
    q = max(1, int(far / 6))
    size = (max(2, im.shape[1] // q), max(2, im.shape[0] // q))
    w = cv2.resize(weight, size, interpolation=cv2.INTER_AREA)
    v = cv2.resize(im * weight[..., None], size, interpolation=cv2.INTER_AREA)
    blur = lambda x: cv2.GaussianBlur(x, (0, 0), far / q, borderType=cv2.BORDER_REPLICATE)
    out = blur(v) / np.maximum(blur(w), 1e-4)[..., None]
    return cv2.resize(out, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_CUBIC)


def field(places, off, shape, far):
    """From what is wrong at a few places to what is wrong everywhere: near one of them as there, between them something between."""
    q = 16
    yy, xx = np.mgrid[0:shape[0]:q, 0:shape[1]:q].astype(np.float32)
    total, out = np.full(xx.shape, 1e-9, np.float32), np.zeros((*xx.shape, 3), np.float32)
    for (x, y), o in zip(places, off):
        w = 1 / (((xx - x) ** 2 + (yy - y) ** 2) / far ** 2 + 0.05) ** 1.5
        total += w
        out += w[..., None] * o
    out = cv2.GaussianBlur(out / total[..., None], (0, 0), far / q / 4, borderType=cv2.BORDER_REPLICATE)
    return cv2.resize(out, (shape[1], shape[0]), interpolation=cv2.INTER_CUBIC)


def put(im, how):
    """im: 0 to 1 as on a screen, with what is bag in the fourth channel."""
    alpha = im[:, :, 3]
    c = to_light(im[:, :, :3])
    there = (alpha > 0.9).astype(np.float32)
    if "same" in how:
        want = to_light(np.array([int(how["color"][i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255)
        want = np.log(want / (want @ LUMA))
        off = []
        for x, y in how["same"]:
            seen = np.median(c[max(0, y - 4):y + 5, max(0, x - 4):x + 5].reshape(-1, 3), axis=0) + 1e-4
            off.append(want - np.log(seen / (seen @ LUMA)))
        c = c * (np.exp(field(how["same"], off, c.shape, how.get("near", 160))) if len(off) > 1 else np.exp(off[0]))
    if "even" in how:
        color, light, far = how["even"]
        log = np.log(c + 0.004)
        y = log @ LUMA
        asked = there * (c @ LUMA < to_light(np.float32(how.get("under", 256) / 255)))
        middle = lambda v: np.average(v[asked > 0], axis=0)
        tint, level = slow(log - y[..., None], asked, far), slow(np.dstack([y] * 3), asked, far)
        to = middle(tint)
        if "cloth" in how:
            want = np.log(to_light(np.array([int(how["cloth"][i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255) + 0.004)
            to = want - want @ LUMA
        dark = 1.0
        if "under" in how:                              # from there on, up to twice as bright, less and less
            low = float(to_light(np.float32(how["under"] / 255)))
            dark = 1 - np.clip((cv2.GaussianBlur(c @ LUMA, (0, 0), 1.2) - low) / low, 0, 1)[..., None]
        c = c * np.exp(-color * (tint - to) * dark - light * (level - middle(level)))      # one number for all three colors
    c = c * 2 ** how.get("stops", 0)
    if how.get("black"):
        b = float(to_light(np.float32(how["black"] / 255)))
        c = np.clip(c - b, 0, None) / (1 - b)
    if how.get("curve", 1) != 1:
        y = np.maximum(c @ LUMA, 1e-6)
        pivot = float(np.exp(np.average(np.log(y[there > 0])))) if there.any() else 0.18
        bent = pivot * (y / pivot) ** how["curve"]
        c = c * (bent / y)[..., None]
    if how.get("dye", 1) != 1:
        y = (c @ LUMA)[..., None]
        c = y + (c - y) * how["dye"]
    top = c.max(axis=2, keepdims=True)                  # what would be too bright leans over instead of being cut off
    c = np.where(top > 0.8, c * (0.8 + 0.2 * np.tanh((top - 0.8) / 0.2)) / np.maximum(top, 1e-6), c)
    return np.dstack([np.clip(to_screen(c), 0, 1), alpha])


def one(job):
    im = np.asarray(Image.open(job["from"]).convert("RGBA")).astype(np.float32) / 255
    Image.fromarray((put(im, job["light"]) * 255 + 0.5).astype(np.uint8), "RGBA").save(job["to"], compress_level=1)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    with open(sys.argv[1], encoding="utf-8") as fh:
        jobs = json.load(fh)
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(one, jobs))
