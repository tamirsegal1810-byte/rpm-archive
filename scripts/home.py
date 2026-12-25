"""What the home page needs besides its text: the photographs in their sizes, the rail with every color, and its own style
and script. scripts/build.py calls it; the text is pages/home.html, the pictures come from scripts/home_pictures.js.

In pages/home.html:
    {{photo:NAME|what it shows|how wide it stands on the page}}      a crop from photos/home/, by its name in the table
    {{photo:NAME|...|...|now}}                                       the same, asked for at once: for the first screen only.
    {{photo:NAME|...|...|OTHER}}                                     the same, and on a phone another crop in its place
    A phone has three points to every pixel and no eye sees them all, so for a phone the width is given a quarter too small.
    {{rack}}                                                         every color on a few rails, each a link to its bag
    {{year:2009}}                                                    a year, cut from cloth
    {{name:CODE}}                                                    the name of a color as the record has it
"""
import html
import json
import os
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SHARE = ("/photos/share-home.jpg", "Before it was RPM. One Nike SB backpack made of two photographs, the left half black, the right half tan, with the words woven into a strap across it.")
esc = html.escape


def load(path):
    try:
        with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
            return json.load(fh)
    except FileNotFoundError:
        sys.exit(f"{path} is missing: run  node scripts/home_pictures.js")


def stamp():
    """Changes when the style or the script of the home page does. Theirs alone: the other pages stay as they are."""
    n = 0
    for f in ("home.css", "home.js"):
        with open(os.path.join(ROOT, f), "rb") as fh:
            for byte in fh.read():
                n = (n * 131 + byte) % 2 ** 32
    return f"{n:08x}"


def shot(name):
    return load("photos/home/pictures.json").get(name) or sys.exit(f"pages/home.html: no photograph is called {name}")


def sizes_of(name):
    (_, _, w, h), widths = shot(name)["box"], sorted(shot(name)["widths"])
    return w, h, widths, ", ".join(f"/photos/home/{name}-{x}.webp {x}w" for x in widths)


def photo(arg):
    name, alt, sizes, more = (arg.split("|") + ["", "", ""])[:4]
    w, h, widths, several = sizes_of(name)
    big, now = widths[-1], more == "now"
    img = (f'<img src="/photos/home/{name}-{widths[len(widths) // 2]}.webp"' + (f' srcset="{several}" sizes="{esc(sizes or "100vw")}"' if len(widths) > 1 else "")
           + f' width="{big}" height="{round(big * h / w)}" alt="{esc(alt)}"' + (' decoding="sync" fetchpriority="high"' if now else ' decoding="async" loading="lazy"') + ">")      # what is on the first screen comes first, and all of it at once
    if shot(name).get("avif"):                              # the same photograph at less than half the weight, for browsers that can read it
        img = f'<picture><source type="image/avif" srcset="{several.replace(".webp", ".avif")}" sizes="{esc(sizes or "100vw")}">{img}</picture>'
    if not more or now:
        return img
    w, h, widths, several = sizes_of(more)                 # another crop of the same photograph, for a phone
    return f'<picture><source media="(max-width: 43.99rem)" srcset="{several}" sizes="75vw" width="{widths[-1]}" height="{round(widths[-1] * h / w)}">{img}</picture>'


def named(bag):
    return f'{bag["code"]}, {" / ".join(bag["parts"])}'


RACK = (("wide", 3), ("mid", 4), ("tall", 5))      # how many rails there are on a screen that is wide, about square, or a phone's
ON_RAIL = "(max-aspect-ratio: 7/10) 20vw, (max-aspect-ratio: 11/10) 18vw, 12vw"      # about how wide a bag hangs there. How wide exactly is up to home.css, because every one has to fit in whole


def hung(code):
    """One bag on the wall, by itself (scripts/hang.py)."""
    small = f"/pictures/rack/{code}"
    return (f'<picture><source type="image/avif" srcset="{small}-240.avif 240w, {small}-400.avif 400w" sizes="{ON_RAIL}">'
            f'<img src="{small}.webp" width="240" height="{tall(code)}" alt="" loading="lazy" decoding="async" fetchpriority="low"></picture>')


def tall(code):
    """How high the picture of a bag is: a photographed one may have long straps."""
    with open(os.path.join(ROOT, f"pictures/rack/{code}.webp"), "rb") as fh:
        head = fh.read(30)
    return int.from_bytes(head[27:30], "little") + 1      # in a WebP with clear parts the height, less one, is there


def rack(bags):
    """Every color there is, side by side on a few rails, each a link to its bag and each a picture by itself. How many hang on a rail follows from the shape of the screen."""
    codes, by = load("pictures/rack/rack.json")["codes"], {b["code"]: b for b in bags}
    if set(codes) != set(by) or [c for c in codes if by[c]["look"]] != [c for c in codes if c in by][:sum(bool(b["look"]) for b in bags)]:
        print("the rack on the home page is out of date: run  node scripts/home_pictures.js rail rack")
    codes = [c for c in codes if c in by and os.path.exists(os.path.join(ROOT, f"pictures/rack/{c}.webp"))]
    many = "".join(f"--{name}:{-(-len(codes) // rails) - 1};" for name, rails in RACK)
    links = "".join(f'<li{" class=long" if tall(c) > 240 * 1.54 else ""}><a href="/bags/{c}/" data-code="{c}" aria-label="{esc(named(by[c]))}{"" if by[c]["look"] else ", no photo yet"}">{hung(c)}</a></li>' for c in codes)
    return f'<div class="rows" style="{many}"><ul aria-label="Every color found so far">{links}</ul></div>'


def year(which):
    """A year cut from the cloth of the bag that hangs over it."""
    return f'<img class="year" src="/pictures/rack/year-{which}-520.webp" srcset="/pictures/rack/year-{which}-520.webp 520w, /pictures/rack/year-{which}.webp 1040w" sizes="(max-width: 43.99rem) 44vw, 24vw" width="1040" height="500" alt="{which}" loading="lazy" decoding="async">'


def names(bag):
    """A color of three names breaks between them, never before a stroke."""
    return " ".join(f'<span class="whole">{esc(p)}{"&nbsp;/" if i < len(bag["parts"]) - 1 else ""}</span>' for i, p in enumerate(bag["parts"]))


def head():
    v = stamp()
    return f"""
    <link rel="stylesheet" href="/home.css?{v}">
    <script src="/home.js?{v}" defer></script>"""
