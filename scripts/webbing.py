#!/usr/bin/env python3
"""Weaves the cloth of the straps on the front page: cloth/webbing.webp.

    python3 scripts/webbing.py        needs numpy, opencv-python and Pillow

The letters on the straps are laid out in rows of thread, every second row half a step to the side (scripts/weave_letters.py). This is the
same cloth without letters, lit by the lamp of the page: white where the thread catches it, black where one dives under the next, and clear
where neither. So it lies over any strap, whatever its color, and over the letters too. It is one repeat, 32 steps wide and 16 rows high, and
home.css lays it so that its rows are the rows of the letters."""
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
ROW, STEP = 10, 8                                       # pixels to a row, and to a step along it: 0.8 of a row, as in the letters
ROWS, STEPS, FINE = 16, 32, 4                           # and it is worked out four times as fine
LAMP = np.array([-0.50, -0.70, 0.80]) / np.linalg.norm([-0.50, -0.70, 0.80])

rng = np.random.default_rng(2007)
H, W = ROWS * ROW * FINE, STEPS * STEP * FINE
y, x = np.mgrid[0:H, 0:W].astype(np.float32) / FINE
row = np.floor(y / ROW).astype(int)
v = y / ROW - row - 0.5
u = x / STEP - 0.5 * (row % 2)
step = np.floor(u).astype(int) % STEPS
u = u - np.floor(u) - 0.5
each = lambda spread: 1 + spread * rng.standard_normal((ROWS, STEPS))[row, step]      # no two threads are quite alike
high = np.sqrt(np.clip(1 - (2 * v * 0.96) ** 2, 0, 1)) * (0.70 + 0.30 * np.cos(2 * np.pi * u)) * each(0.07) * 3.1
high += 0.16 * np.sin(2 * np.pi * (x * 0.9 + y * 1.4) / 4.0) * (np.abs(v) < 0.42)      # the thread is twisted
wrap = cv2.copyMakeBorder(high.astype(np.float32), 16, 16, 16, 16, cv2.BORDER_WRAP)
wrap = cv2.GaussianBlur(wrap, (0, 0), 0.10 * ROW * FINE / 4)
gx, gy = cv2.Sobel(wrap, cv2.CV_32F, 1, 0, ksize=3) / 8 * FINE, cv2.Sobel(wrap, cv2.CV_32F, 0, 1, ksize=3) / 8 * FINE
k = np.sqrt(1 + gx ** 2 + gy ** 2)
lit = np.clip((-gx * LAMP[0] - gy * LAMP[1] + LAMP[2]) / k, 0, None) / LAMP[2]
lit = cv2.resize(lit[16:-16, 16:-16], (STEPS * STEP, ROWS * ROW), interpolation=cv2.INTER_AREA) * (1 + 0.03 * rng.standard_normal((ROWS * ROW, STEPS * STEP)))
over = lit - np.median(lit)
alpha = np.where(over > 0, np.clip(over * 0.30, 0, 0.20), np.clip(-over * 0.42, 0, 0.42))
alpha = np.round(alpha * 255 / 9) * 9                   # fewer steps than an eye can tell apart, and half the weight
out = np.zeros((*alpha.shape, 4), np.uint8)
out[..., :3] = np.where(over > 0, 255, 0)[..., None]
out[..., 3] = alpha
out[out[..., 3] == 0] = 0
file = os.path.join(ROOT, "cloth", "webbing.webp")
Image.fromarray(out, "RGBA").save(file, lossless=True, quality=100, method=6)
print("cloth/webbing.webp", out.shape[1], "x", out.shape[0], os.path.getsize(file) // 1024, "KB")
