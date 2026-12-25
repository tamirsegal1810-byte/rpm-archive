#!/usr/bin/env python3
"""Encodes a picture as AVIF. The two photographs on the cover of the home page weigh less than half that way, and the weave
of the cloth stays. scripts/home_pictures.js calls it; browsers that cannot read AVIF get the WebP beside it.

    python3 scripts/avif.py picture.png picture.avif

Needs Pillow 11.3 or later (pip install pillow)."""
import sys

try:
    from PIL import Image, features
    if not features.check("avif"):
        raise ImportError
except ImportError:
    sys.exit("no AVIF: needs Pillow 11.3 or later (pip install pillow)")

Image.open(sys.argv[1]).save(sys.argv[2], "AVIF", quality=52, speed=3)
