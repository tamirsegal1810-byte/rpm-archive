#!/usr/bin/env python3
"""The bag on the cover of the home page: the left half of the black BA2037-089 and the right half of the tan BA2037-330.

    python3 scripts/cover.py          writes photos/cover/black.webp and photos/cover/tan.webp
    node scripts/home_pictures.js photos      then cuts the sizes for the page from them, as from any other photograph

Two bags that were photographed in two rooms: one stood on a sofa and was seen from above, the other hung from a hook and sagged.
So their handles, their rims and their rows of webbing lie at different heights. Here both are set upright, the seam down the middle
plumb, and stretched a little up or down until handle, rim and rows meet halfway between the two. Nothing is painted, nothing is
added, and no part of one bag is put on the other. The rooms are left out along the edge of each cut-out, and the last few pixels
of an edge take the color of the cloth beside them instead of the light of the door behind them.

The numbers below were read off the two photographs with a grid (25 December 2026). With new photographs of both bags, taken on one
wall in one light, they have to be read again, or are not needed at all. Needs opencv-python, numpy and scipy."""
import os

import cv2
import numpy as np
from scipy.interpolate import PchipInterpolator

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
UNIT = os.path.join(ROOT, "photos", "construction", "RPM-UNIT-00%d-%s")

# Where the cut-outs lie in their photographs, and the black photograph in the pixels of the tan one.
CUT_TAN = np.array([[1.4331, 0, 209.4602], [0, 1.4331, 75.2289]])
CUT_BLACK = np.array([[1.5654, 0.1151, 61.3303], [-0.1151, 1.5654, 212.5772]])
ONTO = np.array([[0.878416, -0.061521, 81.089], [0.061521, 0.878416, -196.1253]])
# The seam in the pixels of the tan photograph: from here, and this much to the right with every one down. The stitches in the middle of the tan bag
# lie a little to the right of that line, so it is cut there.
SEAM, LEAN, STITCHES = 783.3, 0.06768, 8

# What lies on the seam, from the top: its height on the black bag and on the tan one.
LADDER = np.array([
    (18, 91), (67, 126),                 # the handle, outside and inside
    (150, 212), (194, 241), (227, 259),  # the rim at the back, and the piping of the front, above and below
    (343, 347), (428, 432), (529, 520), (611, 600), (701, 688), (776, 766), (866, 857), (910, 934),      # the rows of webbing, above and below
    (999, 1007), (1081, 1083), (1177, 1171), (1258, 1248), (1343, 1270), (1395, 1345),
    (1610, 1683)], float)                # the foot of the bag
# How far each row strays from level, 0, 100, 200, 300 and 400 away from the seam.
ROWS = np.array([387, 565, 733, 892, 1043, 1213, 1338], float)
STRAY_BLACK = np.array([(0, -12, -20, -25, -28), (0, -13, -21, -24, -26), (0, -6, -13, -20, -28), (0, 2, 4, 3, 0), (0, 0, 0, 1, 0), (0, -1, -6, -14, -18), (0, 2, -8, -30, -37)], float)
STRAY_TAN = np.array([(0, 2, -5, -10, -14), (0, -6, -13, -18, -22), (0, 0, -6, -11, -16), (0, 0, -6, -12, -17), (0, -3, -5, -6, -8), (0, 0, 0, -2, -3), (0, 12, 24, 36, 44)], float)

# The piece that is kept, measured from the seam: how far out, and from where to where down, to the ends of the loose straps: on a phone the
# whole bag shows for a moment while it opens. Each half reaches 2 over the seam.
WIDE_BLACK, WIDE_TAN, ABOVE, BELOW = 660, 600, 30, 2210
# The black photograph has a little more to show than the tan one, 752 pixels where that has 662. Both come out equally high on the page.
FINER = 752 / 662


def height(side):
    """From a height at which both meet to the height at which it lies on this one."""
    level, own = LADDER.mean(axis=1), LADDER[:, side]
    inside = PchipInterpolator(level, own)
    return lambda v: np.where(v < level[0], v - level[0] + own[0], np.where(v > level[-1], v - level[-1] + own[-1], inside(np.clip(v, level[0], level[-1]))))


def stray(table):
    columns = [PchipInterpolator(ROWS, table[:, j]) for j in range(5)]

    def at(far, v):
        v = np.clip(v, ROWS[0], ROWS[-1])
        far = np.clip(far, 0, 400)
        j = np.minimum((far // 100).astype(int), 3)
        k = far / 100 - j
        all_ = np.stack([c(v) for c in columns])
        return np.take_along_axis(all_, j[None], 0)[0] * (1 - k) + np.take_along_axis(all_, j[None] + 1, 0)[0] * k
    return at


def edged(photo, cut, onto, shrink, band):
    """The photograph and what of it is bag. The edge is taken in by `shrink`; the last `band` pixels before it take the color of the cloth beside them."""
    a = cv2.warpAffine(cut[:, :, 3], onto, (photo.shape[1], photo.shape[0]), flags=cv2.INTER_CUBIC)
    solid = (a > 127).astype(np.uint8)
    far = cv2.GaussianBlur(cv2.distanceTransform(solid, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - solid, cv2.DIST_L2, 5), (0, 0), 2.2)
    inner = (far > band).astype(np.uint8)
    _, label = cv2.distanceTransformWithLabels(1 - inner, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(inner)
    first = np.zeros((label.max() + 1, 2), int)
    first[label[ys, xs]] = np.stack([ys, xs], 1)
    near = first[label]
    cloth = cv2.GaussianBlur(cv2.GaussianBlur(photo, (0, 0), 2.2)[near[..., 0], near[..., 1]], (0, 0), 2)
    share = np.clip((band - far) / (band - shrink), 0, 1)[..., None]
    return (photo * (1 - share) + cloth * share).astype(np.uint8), (np.clip((far - shrink) / 1.8 + 0.5, 0, 1) * 255).astype(np.uint8)


def half(photo, alpha, side, table, left, right, scale, back=None, over=0):
    """One half, upright and level: `left` and `right` say how far it goes from the seam, `scale` how many pixels there are to one of the tan photograph."""
    v, u = np.mgrid[0:round((BELOW + ABOVE) * scale), 0:round((right - left) * scale)].astype(np.float64)
    u, v = u / scale + left, v / scale - ABOVE
    down = np.array([LEAN, 1]) / np.hypot(LEAN, 1)
    v = height(side)(v) + stray(table)(np.abs(u), v)
    x, y = SEAM + (u + over) * down[1] + v * down[0], -(u + over) * down[0] + v * down[1]
    if back is not None:
        x, y = back[0, 0] * x + back[0, 1] * y + back[0, 2], back[1, 0] * x + back[1, 1] * y + back[1, 2]
    x, y = x.astype(np.float32), y.astype(np.float32)
    bag = cv2.remap(photo, x, y, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    return np.dstack([bag, cv2.remap(alpha, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)])


def main():
    read = lambda n, what, how=cv2.IMREAD_COLOR: cv2.imread(UNIT % (n, what), how)
    tan, tan_a = edged(read(2, "bag.jpg"), read(2, "cutout.webp", cv2.IMREAD_UNCHANGED), CUT_TAN, 3, 9)
    black, black_a = edged(read(1, "bag.jpg"), read(1, "cutout.webp", cv2.IMREAD_UNCHANGED), CUT_BLACK, 2.5, 7)
    out = os.path.join(ROOT, "photos", "cover")
    os.makedirs(out, exist_ok=True)
    for name, picture in (("black", half(black, black_a, 0, STRAY_BLACK, -WIDE_BLACK, 2, FINER, cv2.invertAffineTransform(ONTO))),
                          ("tan", half(tan, tan_a, 1, STRAY_TAN, -2, WIDE_TAN, 1, over=STITCHES))):
        picture[picture[:, :, 3] == 0] = 0
        cv2.imwrite(os.path.join(out, f"{name}.webp"), picture, [cv2.IMWRITE_WEBP_QUALITY, 95])
        print(f"photos/cover/{name}.webp", f"{picture.shape[1]} x {picture.shape[0]}", f'{os.path.getsize(os.path.join(out, f"{name}.webp")) // 1024} KB')


if __name__ == "__main__":
    main()
