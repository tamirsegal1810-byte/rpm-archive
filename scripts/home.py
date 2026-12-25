"""What the home page needs besides its text: the photographs in their sizes, the rail with every color, and its own style
and script. scripts/build.py calls it; the text is pages/home.html, the pictures come from scripts/home_pictures.js.

In pages/home.html:
    {{photo:NAME|what it shows|how wide it stands on the page}}      a crop from photos/home/, by its name in the table
    {{photo:NAME|...|...|now}}                                       the same, asked for at once: for the first screen only
    A phone has three points to every pixel and no eye sees them all, so for a phone the width is given a quarter too small.
    {{piece:NAME|what it shows|how wide|PHOTOGRAPH|words}}           a crop in a band of them, as wide as its shape asks; it opens the photograph it was cut from
    {{strips}}                                                       one link for every color on the rail
    {{hung:CODE}}                                                    the bag that hangs from the rail until another is chosen
    {{name:CODE}}                                                    the name of a color as the record has it
"""
import html
import json
import os
import sys

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SHARE = ("/photos/share-home.jpg", "Built to carry a board. One Nike SB backpack made of two photographs: the left half black, the right half tan, joined along the seam in the middle.")
CARBON = "#1b1b1a"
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


def photo(arg):
    name, alt, sizes, now = (arg.split("|") + ["", "", ""])[:4]
    (_, _, w, h), widths = shot(name)["box"], sorted(shot(name)["widths"])
    big, middle = widths[-1], widths[len(widths) // 2]
    several = f' srcset="{", ".join(f"/photos/home/{name}-{x}.webp {x}w" for x in widths)}" sizes="{esc(sizes or "100vw")}"' if len(widths) > 1 else ""
    return f'<img src="/photos/home/{name}-{middle}.webp"{several} width="{big}" height="{round(big * h / w)}" alt="{esc(alt)}" decoding="async"{" fetchpriority=" + chr(34) + "high" + chr(34) if now else " loading=" + chr(34) + "lazy" + chr(34)}>'


def piece(arg):
    name, alt, sizes, whole, words = (arg.split("|") + [""] * 4)[:5]
    _, _, w, h = shot(name)["box"]
    img = photo(f"{name}|{alt}|{sizes}")
    return f'<li style="--r:{w / h:.3f}">' + (f'<a href="/photos/construction/{whole}.jpg" data-zoom>{img}</a>' if whole else img) + (f"<p>{words}</p>" if words else "") + "</li>"


def named(bag):
    return f'{bag["code"]}, {" / ".join(bag["parts"])}'


def strips(bags):
    """Every color on the rail, each a link to its bag, in the order in which the band was drawn. The ones nobody has photographed hang at the end, empty."""
    rail, by = load("pictures/rail/rail.json")["codes"], {b["code"]: b for b in bags}
    drawn, bare = [c for c in rail if c in by], [b for b in bags if b["look"] is None]
    late = [b["code"] for b in bags if b["look"] and b["code"] not in rail]
    if late or len(drawn) < len(rail):
        print(f"the rail on the home page is out of date ({', '.join(late) or 'a bag has gone'}): run  node scripts/home_pictures.js rail")
    return (f'<ul class="strips" aria-label="Every color found so far" style="--n:{len(rail)};--all:{len(drawn) + len(bare)}">'
            + "".join(f'<li><a href="/bags/{c}/" data-code="{c}" style="--i:{rail.index(c)}" aria-label="{esc(named(by[c]))}"></a></li>' for c in drawn)
            + "".join(f'<li><a class="bare" href="/bags/{b["code"]}/" data-code="{b["code"]}" aria-label="{esc(named(b))}, no photo yet"></a></li>' for b in bare) + "</ul>")


def names(bag):
    """A color of three names breaks between them, never before a stroke."""
    return " ".join(f'<span class="whole">{esc(p)}{"&nbsp;/" if i < len(bag["parts"]) - 1 else ""}</span>' for i, p in enumerate(bag["parts"]))


def hung(bag, how):
    """What hangs from the rail before anyone touches it. home.js writes the same words for the others, out of bags.js."""
    w, h = load("pictures/rail/rail.json")["sheet"]
    return (f'<a class="hung" href="/bags/{bag["code"]}/" data-code="{bag["code"]}"><span class="hanger"><img src="/pictures/rail/{bag["code"]}.webp" width="{w}" height="{h}" alt="" loading="lazy" decoding="async"></span>'
            f'<span class="told"><b>{names(bag)}</b><span class="code">{bag["base"]} {bag["no"]}</span><span>{esc(bag["told"])}</span><i>{how}</i></span></a>')


def head():
    v = stamp()
    return f"""
    <link rel="preload" as="font" type="font/woff2" href="/fonts/league-gothic.woff2" crossorigin>
    <link rel="stylesheet" href="/home.css?{v}">
    <script src="/home.js?{v}" defer></script>"""
