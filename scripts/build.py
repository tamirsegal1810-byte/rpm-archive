#!/usr/bin/env python3
"""Writes the pages of the site from the corpus.

Run from anywhere:    python3 scripts/build.py            writes every page
                      python3 scripts/build.py --check    only says whether the pages are up to date

What it reads: corpus/*.csv (the record; never written to), cloth/look.js (how each bag looks) and pages/ (the texts).
What it writes: index.html, bags/, history/, essay/, about/, 404.html, bags.js, research/records/ (the record as one plain page), research/dublin-core.csv and dublin-core-photos.csv, sitemap.xml and
robots.txt. Do not edit those by hand: the next run replaces them. Standard library only.
"""
import csv
import html
import io
import json
import mimetypes
import os
import re
import shutil
import sys

import home

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SITE = "https://rpmarchive.net"
REPO = "https://github.com/tamirsegal1810-byte/rpm-archive"
KINDS = ["Black", "Grey", "Blue", "Purple", "Green", "Brown", "Red", "Camo", "Flowers and leaves", "Other prints"]
MONTHS = "January February March April May June July August September October November December".split()
PICTURE = (720, 1052)                                      # the size of a picture in pictures/

FRONTS = {
    "buckles": ("Two buckled straps", "buckle buckles buckled"),
    "plates": ("Two straps with a stitched panel", "panel panels plate plates stitched"),
    "wide": ("Two wide straps and a small patch", "wide straps patch"),
    "panel": ("One strap with a stitched panel, one with a small patch", "panel panels stitched patch"),
}
# Bags nobody has photographed yet, hung by what their color is called.
UNSEEN = {
    "BA4592-030": "Black", "BA4592-036": "Grey", "BA4592-661": "Red",
    "BA5130-021": "Grey", "BA5130-235": "Brown", "BA5130-464": "Blue", "BA5130-677": "Red",
    "BA5131-010": "Camo", "BA5403-365": "Green", "BA5403-611": "Red",
}
# Numbers a bag went by here before its label was read. Their addresses, and a search for them, lead to the right one.
WAS = {"BA2037-222": "BA2037-330", "BA2037-223": "BA2037-330"}
# Bags known from a photograph alone, their code unknown: the name of each in cloth/look.js, and what the record says of it.
NO_CODE = {
    "turquoise-2009": {
        "id": "RPM-NOCODE-001", "color": "turquoise", "also": "Buzz Lightyear", "extent": "30 x 50 cm", "seen": "RPM-SOURCE-126", "sources": ["RPM-SOURCE-126", "RPM-SOURCE-127", "RPM-SOURCE-128"],
        "note": ["inferred: RPM", "perhaps: BA2449"],
    },
}
esc = html.escape


def front(look):
    """Which of the fronts a backpack wears. A photographed one wears none of them unless look.js says so."""
    if not look or look.get("shape"):
        return None
    return look.get("front") or (None if look.get("photo") else "wide")


# ---------- Reading the record ----------
def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8", newline="") as fh:
        return [{k: (v or "").strip() for k, v in row.items()} for row in csv.DictReader(fh)]


def clean(value):
    """The corpus keeps notes to itself, [confirm] and [infer]; the pages say the same in words."""
    return re.sub(r"\s+", " ", re.sub(r"\[(?:confirm|infer)(?: in hand)?\]", "", value or "")).strip()


def rough(value):
    return "[infer]" in (value or "")


def unsure(value):
    return "[confirm]" in (value or "")


def spell(value, whole=True):
    """2021-10-14 as October 14, 2021; with whole=False, the day is left out."""
    y, m, d = (clean(value).split("-") + [None, None])[:3]
    if not m:
        return y
    return f"{MONTHS[int(m) - 1]} {int(d)}, {y}" if d and whole else f"{MONTHS[int(m) - 1]} {y}"


def last(value):
    y, m, d = (clean(value).split("-") + [None, None])[:3]
    return f"{y}-{m or '99'}-{d or '99'}"


def full_codes(source):
    return [c for c in (x.strip() for x in source["style_codes_named"].split(";")) if re.fullmatch(r"[A-Z]{2}\d{4}-\d{3}", c)]


def matched(source):
    """Codes tied to a page by barcode or photograph, not printed on it."""
    return re.findall(r"\b([A-Z]{2}\d{4}-\d{3}) \[infer\]", source["style_codes_named"])


def capitals(text):
    return re.sub(r"(^|[\s/])\S", lambda m: m[0].upper(), clean(text))


def shop(source):
    return re.sub(r" listing$|,.*$", "", re.sub(r"^Nike \(.*$", "Nike", clean(source["publisher"])))


def resold(source):
    """Sold on or photographed years later: says nothing about when the bag was new. A dated review does: it was around by then."""
    return source["source_type"] == "reader_photograph" or (source["source_type"] == "listing" and "review" not in source["notes"]) or "KicksCrew" in source["publisher"]


def owner(unit):
    """Whose bag it is, if it is not in the archive's hands. Its photographs are theirs too, and are shown with their consent."""
    if clean(unit["custody"]) == "in_hand":
        return ""
    m = re.search(r"Owner and photographer: ([^.(]+)", unit["notes"])
    return m[1].strip() if m else sys.exit(f"{unit['unit_id']}: its notes do not say whose bag it is (Owner and photographer: ...)")


SHOTS = re.compile(r"(?:(\d{3}) )?front: (https?:[^\s;]+)(?: back: (https?:[^\s;]+))?")


def read_bag(code, sources, units, look):
    """Everything the record holds on one color, put together from the pages that name its code."""
    base, no = code[:-4], code[-3:]
    mine = [s for s in sources if code in full_codes(s)]
    also = [s for s in sources if code in matched(s)]
    nike, shops = [], []
    for s in mine:
        shot = next(({"front": m[2], "back": m[3] or "", "from": s} for m in SHOTS.finditer(s["notes"]) if not m[1] or m[1] == no), None)
        if s["source_type"].startswith("manufacturer"):
            m = re.search(rf"\b{no} ([^;().]+?)(?: \((\d{{4}}-\d\d-\d\d(?: \[confirm\])?)\))?[;.]", s["attests"])
            sale = m[2] if m and m[2] and not unsure(m[2]) else ""
            nike.append({"name": m[1] if m else "", "sale": sale, "model": clean(s["model_names_named"]), "shot": shot, "own": code in s["url"], "from": s})
        else:
            m = re.match(r"^(.*?)\s*(?:\(([^()]+)\))?$", clean(s["model_names_named"]))
            shops.append({"name": m[2] or "", "model": m[1], "shot": shot, "from": s})
    nike.sort(key=lambda x: not x["own"])
    by = nike + [x for x in shops if x["shot"]] + shops
    shots = [x["shot"] for x in shops + nike if x["shot"]] or [{"front": m[2], "back": m[3] or "", "from": s} for s in also for m in SHOTS.finditer(s["notes"]) if not m[1] or m[1] == no]      # a page matched by name or photograph, if no page with the code has a photo
    page_only = next((s for s in mine if "Photographs on the page." in s["notes"]), None)      # it shows photographs, but they cannot be linked one by one
    shots = shots or ([{"front": "", "back": "", "page": clean(page_only["url"]), "from": page_only}] if page_only else [])
    named = next((x for x in by if "/" in x["name"]), None) or next(iter(sorted((x for x in by if x["name"]), key=lambda x: -len(x["name"]))), {"name": ""})
    unit = next((u for u in units if f"{clean(u['style_code'])}-{clean(u['color_suffix'])}" == code), None)
    tag = re.search(r"(?:\b([Ll]abel|[Hh]angtag)\b[^.]*?)?\bmade (\d\d)/(\d{4}), factory (\w+)", " ".join(s["attests"] for s in mine))
    if unit:                                               # the label of the bag in hand comes before the hangtag of another one
        (month, year), factory = clean(unit["production_date"]).split("/"), clean(unit["factory_code"])
    elif tag:
        month, year, factory = tag.groups()[1:]
    else:
        month = year = factory = ""
    dated = sorted((s for s in mine + also if clean(s["publication_date"]) and not unsure(s["publication_date"]) and not resold(s)), key=lambda s: last(s["publication_date"]))
    first = dated[0] if dated else None
    seen = look.get(code)
    name = (seen or {}).get("name") or capitals(named["name"]) or "Color unknown"
    parts = [p.strip() for p in name.split("/")]
    # a seller's title is not what the bag was sold as: Nike's wording first, then a shop's
    model = next((x["model"] for x in nike + [x for x in shops if x["from"]["source_type"] == "shop_page"] if x["model"]), "")
    bag = {
        "code": code, "base": base, "no": no, "look": seen, "unit": unit, "full": " / ".join(parts), "parts": list(dict.fromkeys(parts)), "model": model.replace("batoh", "Backpack"),
        "made": f"{year}-{month}" if year else "", "factory": factory, "other": f"{tag[3]}-{tag[2]}" if tag and unit else "", "sold_label": bool(tag and not unit and (tag[1] or "").lower() == "label"), "sale": next((x["sale"] for x in nike if x["sale"]), ""), "first": first,
        "shot": next((x for x in shots if x["back"]), shots[0] if shots else None), "hangtag": (re.search(r"Photograph of the tag: (https?:\S+)", " ".join(s["notes"] for s in mine)) or [None, ""])[1], "label_shot": (re.search(r"Photograph of the label: (https?:\S+)", " ".join(s["notes"] for s in mine)) or [None, ""])[1],
        "sources": mine + [s for s in also if s not in mine], "kind": seen["kind"] if seen else UNSEEN.get(code, "Other prints"),
    }
    bag["when"] = bag["made"] or bag["sale"] or (clean(first["publication_date"]) if first else "")
    if bag["made"]:
        bag["told"] = f"{'This one' if unit and "Label only:" not in unit['notes'] else 'One'} was made in {spell(bag['made'])}."
    elif bag["sale"]:
        bag["told"] = f"On sale from {spell(bag['sale'], False)}."
    elif first:
        bag["told"] = f"First seen {'around ' if rough(first['publication_date']) else 'in '}{spell(first['publication_date'], False)}."
    else:
        bag["told"] = ""
    return bag


def shade(color):
    v = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = (x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ink(paint):
    return "#000" if shade(paint) > 0.179 else "#fff"      # black or white, whichever reads better on the paint


# With scripts the page waits for site.js to hang the bag. If one of them fails to arrive, the still picture shows instead.
READY = "document.documentElement.className = 'js'; addEventListener('error', e => { if (!window.RPM && (e.target === window || e.target.tagName === 'SCRIPT')) document.documentElement.className = '' }, true)"


# ---------- The end of a page: whose it is ----------
KEEPER, MAIL = "Tamir Segal", ""      # who keeps the archive, and where a message reaches him. With "" for the address no page shows one: better none than one that does not work
GOOGLE = "jDyH1Gw35f7iOYTKuwrKJgQ6rpdldwt-LvSFMeaRbTs"      # in the head of the front page, for Google Search Console: whoever can put it there keeps the site. It is public, and it has to stay
COUNTER = "rpmarchivenikesb"      # the code at goatcounter.com, which counts visits without cookies; only the keeper can see the numbers, behind his own login. "" takes it off every page but research/index.html, which has the line written in by hand
WRITE = f'<a href="mailto:{MAIL}">{MAIL}</a>' if MAIL else ""
WRITE_P = f"<p>{WRITE}</p>" if MAIL else ""
UPDATED = re.search(r"^## (\d{4}-\d\d-\d\d)", open(os.path.join(ROOT, "CHANGELOG.md"), encoding="utf-8").read(), re.M)[1]      # the day of the newest entry. Without it, a search takes some date off a label for the date of the page
RIGHTS = f'<p>© 2026 {KEEPER}. <a href="/about/#rights">All rights reserved</a>. <span>Updated <time datetime="{UPDATED}">{spell(UPDATED)}</time>.</span></p>'
HOME_FOOT = f'<footer class="band end">{RIGHTS}{WRITE_P}<p>Not affiliated with Nike, Inc.</p></footer>'
FOOT = f"""<footer>
        <div><p class="brand">RPM Archive</p><p>An independent collector’s archive of the Nike SB RPM. Not affiliated with Nike, Inc.</p>{WRITE_P}{RIGHTS}</div>
        <nav aria-label="More"><a href="/bags/">Bags</a><a href="/which/">Which RPM is it?</a><a href="/history/">History</a><a href="/essay/">The Year Zero essay</a><a href="/about/">About</a><a href="/research/">Research files</a></nav>
    </footer>"""


# ---------- Pieces of a page ----------
def count(n, one, many=None):
    return f"{n} {one if n == 1 else many or one + 's'}"


def name_html(bag):
    return " ".join(f'<span class="whole">{esc(p)}{"&nbsp;/" if i < len(bag["parts"]) - 1 else ""}</span>' for i, p in enumerate(bag["parts"]))


def coat(bag):
    return f"--paint:{bag['look']['paint']};--on:{ink(bag['look']['paint'])}"


def stripes(bag):
    """Seven straps on the cloth, in plain CSS: what shows before, or instead of, the lit cloth."""
    look = bag["look"]
    rows = [look["straps"][i % len(look["straps"])] for i in range(7)]
    pc = lambda v: f"{v * 100 / 7:.1f}%"
    printed = f",url(/cloth/{bag['code'] if look['print'] is True else look['print']}.svg)" if look.get("print") else ""
    return f"--g:{look['ground']};background-image:linear-gradient({','.join(f'#0000 0 {pc(i + .5)},' + (f"{s} 0 {pc(i + .64)},{look['line']} 0 {pc(i + .86)}," if not i and 'line' in look else '') + f'{s} 0 {pc(i + 1)}' for i, s in enumerate(rows))}){printed}"


def cloths(bags):
    return f'<span class="cloths" data-cloth="{",".join(b["code"] for b in bags)}" aria-hidden="true">' + "".join(f'<i style="--t:{b["look"]["thread"]};{stripes(b)}"></i>' for b in bags) + "</span>"


def how(look):
    """What hangs there: the one word on the small white label that every picture of a bag carries."""
    return "Outline" if not look else "Photograph" if look.get("photo") else "Drawing"


def picture(bag):
    note = f'{how(bag["look"])}: {bag["look"]["note"]}' if bag["look"] else "Not photographed yet, so only its outline is drawn."
    return f'<img src="/pictures/{bag["code"]}.webp" width="{PICTURE[0]}" height="{PICTURE[1]}" alt="{esc(note)}" loading="lazy" decoding="async">'


def tile(bag, line="", tag="li", cls=""):
    blank = "" if bag["look"] else " blank"
    style = f' style="{coat(bag)}"' if bag["look"] else ""
    # the word after the code stands in for the label where the picture is too small to carry one
    under = f'<em>{esc(line)}</em>' if line else bag["code"] + (f'<i>, {how(bag["look"]).lower()}</i>' if bag["look"] else ", no photo yet")
    return f'<{tag}{cls and f" class={chr(34)}{cls}{chr(34)}"}><a class="tile{blank}" href="/bags/{bag["code"]}/"{style} data-code="{bag["code"]}">{picture(bag)}<span class="how" aria-hidden="true">{how(bag["look"])}</span><span class="tag"><b>{name_html(bag)}</b>{under}</span></a></{tag}>'


ICON = {"prev": "M15 4 7 12l8 8", "next": "M9 4l8 8-8 8", "random": "M3 6h4l10 12h4M3 18h4l3-3.6M14 9.6 17 6h4M18 3l3 3-3 3M18 15l3 3-3 3", "find": "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.300 15.300 21 21", "close": "M5 5l14 14M19 5 5 19", "on": "M3 12h17M13 5l7 7-7 7"}


def icon(which):
    return f'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="{ICON[which]}"/></svg>'


def spectrum(bag, wall):
    return f'<div class="spectrum">{"".join(f"""<i style="{stripes(b)}"{" class=at" if b is bag else ""}></i>""" for b in wall)}<input type="range" min="1" max="{len(wall)}" value="{wall.index(bag) + 1}" aria-label="Run through the bags"></div>'


def still(bag):
    """The same wall as a picture: for paper, and for browsers without scripts. Not asked for otherwise."""
    return f'<img class="still" src="/pictures/share/{bag["code"]}.jpg" width="1200" height="630" alt="{esc(how(bag["look"]))}: {esc(bag["called"])} {bag["code"]}, {esc(" / ".join(bag["parts"]))}" loading="lazy">'


def stage(bag, wall):
    """The painted wall on a bag's own page. The script hangs the bag and its number."""
    look = bag["look"]
    what = " ".join(x for x in [look["note"] if look else "No photo of this one has turned up yet, so only its outline hangs here.", bag["told"], (look or {}).get("open")] if x)
    turns = ((-1, "Previous bag", "prev"), (1, "Next bag", "next"), (0, "Any bag", "random"))
    steps = "".join(f'<button class="button icon" type="button" data-step="{n}" aria-label="{t}">{icon(i)}</button>' for n, t, i in turns) if look else ""
    sides = "".join(f'<button class="side {i}" type="button" data-step="{n}" aria-label="{t}">{icon(i)}</button>' for n, t, i in turns[:2]) if look else ""      # on a phone, either side of the bag
    family = (f'/bags/{bag["base"]}/', f'All {bag["base"]}') if bag["kin"] > 1 else ("/bags/", "All bags")
    main = ("" if look else f'<a class="button" href="{send_link(bag["code"])}">Send a photo</a>') + f'<a class="button{"" if look else " quiet"}" data-is="more" href="{family[0]}">{family[1]}</a>'
    note = f'<a class="tab" data-is="tab" href="{"#photos" if look else "/about/#drawings"}">{how(look)}</a>'
    return f"""<section class="stage{'' if look else ' blank'}"{f' style="{coat(bag)}"' if look else ''} data-stage="{bag['code']}" data-own aria-label="One bag">{still(bag)}<div class="stage-in"><div class="left">
    <p class="line" data-is="code">{bag["code"]}</p><div class="num"></div>
    <div class="words"><div aria-live="polite"><h1 class="name" data-is="name">{name_html(bag)}</h1><p class="what" data-is="what">{esc(what)}</p></div>
    <div class="go">{main}{steps}</div></div></div><div class="hook">{sides}</div></div>{note}{spectrum(bag, wall) if look else ''}</section>"""


SERIF = '\n    <link rel="preload" as="font" type="font/woff2" href="/fonts/source-serif-4.woff2" crossorigin>'      # the essay's own letters, sent for with the page: without this they come after the first words are up, and the lines move


def counter():
    """The line that counts a visit: GoatCounter's script, kept here as count.js (ISC license), sends the page, the site somebody came from and the width of the screen."""
    return f'\n    <script data-goatcounter="https://{COUNTER}.goatcounter.com/count" src="/count.js" async></script>' if COUNTER else ""


def page(path, title, description, body, *, picture_=None, extra="", here="", cls="", data=None, index=True):
    """The frame every page shares: head, the webbing, the search, the foot."""
    url = f"{SITE}/{path}"
    img = picture_ or home.SHARE
    nav = "".join(f'<a href="/{p}/"{" aria-current=page" if here == p else ""}>{t}</a>' for p, t in (("bags", "Bags"), ("history", "History"), ("essay", "Essay"), ("about", "About")))
    itself = {"@context": "https://schema.org", "@type": "WebPage", "url": url, "name": title, "dateModified": UPDATED, "isPartOf": {"@type": "WebSite", "name": "RPM Archive", "url": SITE + "/"}}
    ld = "".join(f'\n    <script type="application/ld+json">{json.dumps(d, ensure_ascii=False, separators=(",", ":"))}</script>' for d in (data, itself if index else None) if d)
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{esc(title)}</title>
    <meta name="description" content="{esc(description)}">{'' if index else chr(10) + '    <meta name="robots" content="noindex">'}
    <link rel="canonical" href="{url}">
    <meta property="og:site_name" content="RPM Archive">
    <meta property="og:title" content="{esc(title)}">
    <meta property="og:description" content="{esc(description)}">
    <meta property="og:type" content="website">
    <meta property="og:url" content="{url}">
    <meta property="og:image" content="{SITE}{img[0]}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="{esc(img[1])}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="theme-color" content="#1b1b1a">
    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="icon" href="/icon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="preload" as="font" type="font/woff2" href="/fonts/archivo.woff2" crossorigin>
    <link rel="preload" as="font" type="font/woff2" href="/fonts/rpm-webbing.woff2" crossorigin>
    <link rel="stylesheet" href="/site.css?{VERSION}">
    <script>{READY}</script>{extra}{ld}
    <script src="/cloth/look.js?{VERSION}" defer></script>
    <script src="/cloth/scene.js?{VERSION}" defer></script>
    <script src="/bags.js?{VERSION}" defer></script>
    <script src="/site.js?{VERSION}" defer></script>{counter()}
</head>
<body{f' class="{cls}"' if cls else ''}>
    <a class="skip" href="#main">Skip to the content</a>
    <header class="rail"><div class="strap">
        <a class="brand" href="/">RPM Archive</a>
        <form class="find-open" action="/bags/" role="search" data-find><input type="search" name="q" placeholder="Find a bag" aria-label="Find a bag by its code or color" aria-haspopup="dialog" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><button type="submit" aria-label="Find a bag" aria-haspopup="dialog">{icon('find')}</button></form>
        <nav aria-label="Site">{nav}</nav>
    </div></header>
    <div class="shade"></div>

    <main id="main">
{body}
    </main>

    {HOME_FOOT if cls == "home" else FOOT}
</body>
</html>
"""


# ---------- Pages ----------
def facts(bag, models):
    """The exhibition label: what is known of one bag, in plain words."""
    unit, first, rows = bag["unit"], bag["first"], []
    kin = models[bag["base"]]
    rows.append(("Model", f'<a href="/bags/{bag["base"]}/">{bag["base"]}</a>, {count(len(kin), "color")}' if len(kin) > 1 else f'{bag["base"]}, known in this color only'))
    rows.append(("Color", esc((bag["look"] or {}).get("color") or bag["full"])))
    sold = bag["model"] or EXTRAS.get(bag["base"], {}).get("sold")
    if sold:
        rows.append(("Sold as", esc(sold)))
    if front(bag["look"]):
        rows.append(("Front", FRONTS[front(bag["look"])][0]))
    if bag["made"]:
        rows.append(("Made", f'{spell(bag["made"])}, by {"the label inside one bag" if unit and "Label only:" in unit["notes"] else "the label inside this bag" if unit else "the label inside one bag, photographed by its seller" if bag["sold_label"] else "the hangtag of one bag"}. Factory {esc(bag["factory"])}.{f" Another one’s hangtag says {spell(bag['other'])}." if bag["other"] else ""}'))
    if unit:
        made_of = re.search(r"composition label: ([^;]+)", unit["body_material"])
        rows.append(("Made of", esc(made_of[1]) if made_of else ""))
    if bag["sale"]:
        rows.append(("On sale", f'From {spell(bag["sale"])}, in Nike’s US online store'))
    if not bag["made"] and not bag["sale"] and first:
        where = {"barcode_database": "in a barcode database", "manufacturer_page": "on Nike’s own store page", "listing": "in a buyer’s review on eBay"}.get(first["source_type"]) or f'at {esc(clean(first["publisher"]))}'
        if first["source_type"] == "manufacturer_catalogue":    # printed ahead of the season: the date is not that of a sale
            where = f'in Nike’s catalog for dealers, for {re.match(r"(?:Spring|Summer|Fall|Holiday) [0-9]{4}", first["attests"])[0]}'
        when = ("Around " if rough(first["publication_date"]) else "") + spell(first["publication_date"])
        rows.append(("First seen", f"{when}, {where}"))
    if not bag["when"]:
        only_resold = all(resold(s) for s in bag["sources"])
        rows.append(("Date", "None found yet." + (" It is known only from resale pages, and those don’t say when it was new." if only_resold else "")))
    return "".join(f"<dt>{k}</dt><dd>{v}</dd>" for k, v in rows if v)


def jpeg_size(path):
    """Width and height, read from the file itself: every photograph keeps its own shape on the page."""
    with open(os.path.join(ROOT, path.lstrip("/")), "rb") as fh:
        data = fh.read()
    i = 2
    while i < len(data) - 9:
        kind, length = data[i + 1], int.from_bytes(data[i + 2:i + 4], "big")
        if 0xC0 <= kind <= 0xCF and kind not in (0xC4, 0xC8, 0xCC):
            return int.from_bytes(data[i + 7:i + 9], "big"), int.from_bytes(data[i + 5:i + 7], "big")
        i += 2 + length
    sys.exit(f"{path}: no size found in it")


def row(shown, whose):
    """Photographs side by side, none of them cropped to fit: each column is as wide as its photograph's own shape asks, so that all stand equally high."""
    shown = [(small, full, t, *jpeg_size(small)) for small, full, t in shown]
    cols, three = [round(1000 * w / h) for *_, w, h in shown], len(shown) > 2

    def sharp(i, small):                                   # a second, larger copy, where there is one, for screens that can show it
        big = small.replace(".jpg", "-1000.jpg")
        if not os.path.exists(os.path.join(ROOT, big[1:])):
            return ""
        phone, wide = 92 * cols[i] / sum(cols[:2]), 91 * cols[i] / sum(cols) if three else 38 * cols[i] / sum(cols)
        return f' srcset="{small} {jpeg_size(small)[0]}w, {big} 1000w" sizes="(min-width: 48rem) {wide:.0f}vw, {phone:.0f}vw"'
    figures = "".join(f'<li><a href="{full}" data-zoom><img src="{small}"{sharp(i, small)} width="{w}" height="{h}" alt="{t} of {whose}" loading="lazy"><span>{t}</span></a></li>' for i, (small, full, t, w, h) in enumerate(shown))
    level = lambda some: " ".join(f"minmax(0,{c}fr)" for c in some)
    return f'<ul class="shots{" three" if three else ""}" style="--two:{level(cols[:2])};--all:{level(cols)}">{figures}</ul>'


def photos(bag):
    """Photographs of the real bag. The archive's own are shown, and those a reader sends in; a shop's or Nike's stay where they are, and are linked."""
    unit = bag["unit"]
    alone = ""
    if unit and "Label only:" in unit["notes"]:            # its label is photographed, the bag is not: the drawing stays, and so do the links to photos of others
        u, by = unit["unit_id"], owner(unit)
        shown = [(f"/photos/web/{u}-label.jpg", f"/photos/web/{u}-label-whole.jpg", "The label inside")] + [(f"/photos/web/{u}-composition.jpg", p, "The materials label") for p in [f"/photos/labels/{u}-composition.jpg"] if os.path.exists(os.path.join(ROOT, p[1:]))]
        alone = "<h2>Photographs</h2>" + row(shown, f"{esc(by)}’s {bag['code']}") + f"<p>These labels are in a bag that belongs to {esc(by)}, who posted them on Reddit for the archive. The bag itself has not been photographed for it yet.</p>"
        if not bag["shot"]:
            return alone
    elif unit:
        u, by = unit["unit_id"], owner(unit)
        back = os.path.exists(os.path.join(ROOT, f"photos/web/{u}-back.jpg"))
        badge = os.path.exists(os.path.join(ROOT, f"photos/web/{u}-badge.jpg"))        # a mark of its own, close up
        shown = [(f"/photos/web/{u}-bag.jpg", f"/photos/construction/{u}-bag.jpg", "The front" if back else "The whole bag")] + ([(f"/photos/web/{u}-back.jpg", f"/photos/construction/{u}-back.jpg", "The back")] if back else []) + ([(f"/photos/web/{u}-badge.jpg", f"/photos/construction/{u}-badge.jpg", "The badge on the side pocket")] if badge else []) + [(f"/photos/web/{u}-label.jpg", f"/photos/web/{u}-label-whole.jpg", "The label inside")]
        held = " " + esc(bag["look"]["held"]) if (bag["look"] or {}).get("held") else ""
        return "<h2>Photographs</h2>" + row(shown, f"{esc(by) + '’s' if by else 'the archive’s own'} {bag['code']}") + f"<p>{f'This bag belongs to {esc(by)}, who photographed it for the archive and lets it show the pictures. The room behind the bag is cut away, in the picture above and in the photographs here. In the picture above the light is set for the wall as well, so it can be darker or lighter than they are.' if by else 'This bag is in the archive’s own hands. The picture above is a photograph of it, cut out of its background and with its light set for the wall, so it can be darker or lighter than the photographs here.'}{held}</p>"
    if not bag["shot"]:
        return '<h2>Have one?</h2><p>No photo of this color has turned up yet. <a href="{{send}}">Send one to the archive</a>.</p>'.replace("{{send}}", send_link(bag["code"]))
    s = bag["shot"]["from"]
    whose = "Nike’s own" if s["source_type"].startswith("manufacturer") else "the seller’s" if s["source_type"] == "listing" else f"{esc(shop(s))}’s" if s["source_type"] == "web_article" else "the shop’s"
    links = [(bag["shot"].get("page", ""), "On the shop’s page"), (bag["shot"]["front"], "Front"), (bag["shot"]["back"], "Back"), (bag["hangtag"], "Hangtag"), (bag["label_shot"], "Label inside")]
    reader, posted = next((shop(x) for x in bag["sources"] if x["source_type"] == "reader_photograph"), ""), ""
    if reader:                                             # a reader photographed one, but its label has not been read: the drawing goes by those photographs, the code by the shop
        whose, posted = f"{esc(reader)}’s", f"<p>{esc(reader)} posted photos of this bag on Reddit, under the archive’s post. Its label has not been found yet, so the code comes from the shop, {esc(shop(s))}. If you have one, <a href=\"{send_link(bag['code'])}\">send a photo of the label</a>.</p>"
    kept, safe = re.search(r"Photographs kept by the Internet Archive \((\d{4})-(\d\d)-(\d\d)\)", s["notes"]), ""
    if kept:                                               # the copy nearest to that day: the archive finds it by the date
        copies = [f'<a href="https://web.archive.org/web/{"".join(kept.groups())}/{esc(u)}" rel="noopener" target="_blank">{t.lower()}</a>' for u, t in links if u]
        safe = f" If {'a photo' if len(copies) > 1 else 'the photo'} no longer loads, the Internet Archive has a copy{' of each' if len(copies) > 1 else ''}: {', '.join(copies)}."
    return alone + ('<h2 style="margin-top:2rem">Photos of another one</h2>' if alone else "<h2>Photos of the real one</h2>") + '<ul class="links">' + "".join(f'<li><a href="{esc(u)}" rel="noopener" target="_blank"><span>{t}</span><span>{esc(shop(s))} ↗</span></a></li>' for u, t in links if u) + f"</ul>{posted}<p>The bag above is a drawing. Its colors were read by eye off {whose} photos, and bags with the same front share one outline.{safe}</p>"


def trail(bag):
    """Where each fact comes from: there for whoever opens it."""
    rows = []
    for s in bag["sources"]:
        url, kept = clean(s["url"]), clean(s["archived_url"])
        gone = bool(re.search(r"(?:page|listing)(?: itself)? (?:is gone|no longer loads)", s["notes"]))   # the page, not just a picture on it
        d = clean(s["publication_date"])
        when = ("" if not d or unsure(s["publication_date"]) else ("around " if rough(s["publication_date"]) else "") + spell(d)) or "undated"
        name = esc(clean(s["publisher"]))
        name = f'<a href="{esc(url)}" rel="noopener">{name}</a>' if url.startswith("http") and not gone else name
        more = [f'<a href="{esc(kept)}" rel="noopener">archived copy</a>'] if kept.startswith("http") else []
        more += ["gone by now"] if gone and not kept.startswith("http") else []
        rows.append(f"<li>{name}, {when}{''.join(', ' + m for m in more)}</li>")
    for s, what in bag["besides"]:
        day = clean(s["publication_date"])
        rows.append(f'<li><a href="{esc(clean(s["url"]))}" rel="noopener">{esc(clean(s["publisher"]))}</a>, {spell(day) if day else "undated"}: {esc(what)}</li>')
    if bag["unit"]:
        by = owner(bag["unit"])
        rows.insert(0, f"<li>The label sewn inside {esc(by) + '’s' if by else 'the archive’s own'} bag, {spell(bag['made'])}{', from a photograph' if by else ''}</li>")
    where = f'/research/#/unit/{bag["unit"]["unit_id"]}' if bag["unit"] else f'/research/#/code/{bag["code"]}'
    return f'<details class="trail"><summary>Where this comes from</summary><ul>{"".join(rows)}</ul><p><a href="{where}">This bag in the research files</a></p></details>'


def send_link(code=""):
    """A message on Reddit to the archive's keeper, begun: most who have an RPM are there already. Nothing sent this way enters the record before it is checked."""
    from urllib.parse import quote
    subject = f"A photo of {code}" if code else "A bag for the archive"
    text = f"Code on the label: {code}\n\nPhotos (front, back, and the label inside if you can):\n\nMay the archive show them? Under which name?\n"
    return esc(f"https://www.reddit.com/message/compose/?to=tamir86&subject={quote(subject)}&message={quote(text)}")


def github_link(code=""):
    """The other way in: a new issue on GitHub, for those who have an account."""
    from urllib.parse import quote
    title = f"A photo of {code}" if code else "A bag for the archive"
    body = f"Code on the label: {code}\n\nPhotos (front, back, and the label inside if you can):\n\nMay the archive show them? Whose are they, and under which name?\n"
    return esc(f"{REPO}/issues/new?title={quote(title)}&body={quote(body)}")


def alike(bag, wall, bags):
    kin = [b for b in bags if b["base"] == bag["base"] and b is not bag]
    kin.sort(key=lambda b: (b["look"] is None, wall.index(b) if b in wall else 0, b["code"]))
    same = [b for b in wall if b["kind"] == bag["kind"] and b is not bag and b["base"] != bag["base"]]
    out = ""
    if kin:
        more = f'<a href="/bags/{bag["base"]}/">{"Both" if len(kin) == 1 else f"All {len(kin) + 1}"} colors</a>'
        out += f'<section class="hangs"><div class="wall-top band"><h2>More {bag["base"]}</h2>{more}</div><ul class="wall">{"".join(tile(b) for b in kin[:10])}</ul></section>'
    if same:
        kind = {"Flowers and leaves": "flowers", "Other prints": "prints", "Camo": "camo"}.get(bag["kind"], bag["kind"].lower())
        out += f'<section class="hangs"><div class="wall-top band"><h2>More {kind}</h2><a href="/bags/?color={bag["kind"].split()[0].lower()}">All of them</a></div><ul class="wall">{"".join(tile(b) for b in same[:5])}</ul></section>'
    return out


def printed(bag):
    """The second line on the label, for a bag whose label has been read: the month and the factory, as the record transcribes them."""
    line = re.search(r"'(\d{6}) ([A-Z]{3}(?: [A-Z]{2})?)'", bag["unit"]["label_form_notes"]) if bag["unit"] else None
    return f"<br>{line[1]} <span>{line[2]}</span>" if line else ""


def bag_page(bag, bags, wall, models):
    note = bag["look"]["note"] if bag["look"] else "Known by code and name only; no photo has turned up yet."
    title = f'{bag["called"]} {bag["code"]}, {" / ".join(bag["parts"])} | RPM Archive'
    description = f'{bag["called"]} {bag["code"]}, {" / ".join(bag["parts"])}. {note} {bag["told"]} {(bag["look"] or {}).get("open", "")}'.strip()
    url = f'{SITE}/bags/{bag["code"]}/'
    data = {"@context": "https://schema.org", "@graph": [
        {k: v for k, v in {"@type": "ProductModel", "@id": url, "url": url, "name": f'{bag["called"]} {bag["code"]}', "alternateName": bag["model"], "mpn": bag["code"], "color": bag["full"], "brand": {"@type": "Brand", "name": "Nike SB"}, "description": note,
                           "image": {"@type": "ImageObject", "contentUrl": f'{SITE}/pictures/{bag["code"]}.webp', "caption": "Photograph" if bag["look"].get("photo") else "Drawing, not a photograph"} if bag["look"] else None}.items() if v},
        crumbs([("Bags", "/bags/"), (bag["base"], f'/bags/{bag["base"]}/'), (bag["code"], f'/bags/{bag["code"]}/')])]}
    body = f"""{stage(bag, wall)}
<div id="below">
<section class="facts" id="photos"><div class="card"><p class="code">{bag["base"]} <span>{bag["no"]}</span>{printed(bag)}</p><dl>{facts(bag, models)}</dl>{trail(bag)}</div>
<div class="real">{photos(bag)}</div></section>
{alike(bag, wall, bags)}
</div>"""
    share = (f'/pictures/share/{bag["code"]}.jpg', f'{bag["code"]}, {"an outline" if not bag["look"] else "a photograph" if bag["look"].get("photo") else "a drawing"}: {note}')
    return page(f'bags/{bag["code"]}/', title, description, body, picture_=share, here="bags", data=data, cls="one", extra=early(bag))


def called(base, codes, texts):
    """What a page is titled with, in the words people search for, and only as far as the record goes: a bag from before the name RPM turns up is a
    Nike SB backpack, and one that somebody else ordered goes by their name (`called` in pages/models.json)."""
    name = next(c["model_name"] for c in codes if clean(c["style_code"]) == base)
    return EXTRAS.get(base, {}).get("called") or ("Nike SB backpack" if rough(name) else "Nike SB RPM " + ("duffle bag" if "Duffle" in name else "waist pack" if "Waist" in name else "backpack"))


def early(bag):
    """Where the photographed bag is on the stage, its cut-out is asked for at once: the light copy on a phone."""
    if not (bag["look"] or {}).get("photo"):
        return ""
    full = bag["look"]["photo"]
    cloth = f'\n    <link rel="preload" as="image" href="/cloth/{bag["code"]}.svg">' if bag["look"].get("print") is True else ""
    return cloth + "".join(f'\n    <link rel="preload" as="image" href="{p}" media="({width})">' for p, width in ((full.replace("/construction/", "/web/"), "max-width: 47.99rem"), (full, "min-width: 48rem")))


def crumbs(steps):
    return {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + u} for i, (n, u) in enumerate(steps)]}


def said(n):
    """Seventy-five: a number up to 999 in words, for a heading."""
    ones = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
    if n < 20:
        return ones[n]
    if n < 100:
        return "twenty thirty forty fifty sixty seventy eighty ninety".split()[n // 10 - 2] + (f"-{ones[n % 10]}" if n % 10 else "")
    return f"{ones[n // 100]} hundred" + (f" {said(n % 100)}" if n % 100 else "")


def years(bags):
    found = sorted(b["when"][:4] for b in bags if b["when"])
    return "" if not found else found[0] if found[0] == found[-1] else f"{found[0]} to {found[-1]}"


def model_page(base, bags, wall, texts):
    shown, not_ = [b for b in wall if b["base"] == base], [b for b in bags if b["look"] is None]
    span = years(bags)
    dates = f" Dates found so far run from {span}." if " to " in span else f" Dated {span}." if span else ""
    left = f" {len(not_)} of them still {'waits' if len(not_) == 1 else 'wait'} for a photo." if not_ else ""
    body = f"""<section class="model mark"><div><h1>{base}</h1><p class="say">{esc(texts[base])}</p><p class="say">{count(len(bags), 'color')}.{dates}{left}</p></div>{cloths(shown)}</section>
<section class="hangs" aria-label="All colors"><ul class="wall">{"".join(tile(b) for b in shown + not_)}</ul></section>
<p class="onward"><a class="button" href="/bags/?by=model">All models</a></p>"""
    return page(f"bags/{base}/", f"{bags[0]['called']} {base}: {count(len(bags), 'color')} | RPM Archive", f"{bags[0]['called']} {base}. {texts[base]} {count(len(bags), 'color')}.{dates}", body, picture_=(f'/pictures/share/{shown[0]["code"]}.jpg', f"{base}: {texts[base]}"), here="bags", data={"@context": "https://schema.org", "@graph": [crumbs([("Bags", "/bags/"), (base, f"/bags/{base}/")])]})


def moved(to, title):
    return f"""<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>{esc(title)} | RPM Archive</title><link rel="canonical" href="{SITE}{to}"><meta http-equiv="refresh" content="0;url={to}"><meta name="robots" content="noindex"></head><body><p><a href="{to}">{esc(title)}</a></p></body></html>
"""


def annotate(text, notes):
    """The first edition of the essay, word for word, with the archive's notes standing beside the sentences they belong to."""
    paragraphs = re.split(r"(?<=</p>)\n|(?<=</h2>)\n|(?<=</blockquote>)\n", text.strip())
    out, n = [], 0
    for p in paragraphs:
        asides = []
        for note in notes:
            if note["after"] in p:
                n += 1
                p = p.replace(note["after"], f'{note["after"]}<sup class="ref"><a href="#note-{n}" id="ref-{n}" aria-label="Note {n}">{n}</a></sup>', 1)
                asides.append(f'<div class="note" role="note" id="note-{n}"><a href="#ref-{n}" aria-label="Back to the text">{n}</a> {note["text"]}</div>')
                note["used"] = True
        out.append(p + (f'<div class="notes">{"".join(asides)}</div>' if asides else ""))
    unused = [x["after"] for x in notes if not x.get("used")]
    if unused:
        sys.exit(f"essay: no place found for the note after {unused}")
    return "\n".join(out)


# ---------- The same record as Dublin Core ----------
# Getty's Art & Architecture Thesaurus, each number looked up on 2026-12-20: knapsacks, duffel bags, fanny packs, floral patterns.
GETTY = {"backpack": "aat:300046216", "duffle": "aat:300198924", "waist": "aat:300375359", "flowers": "aat:300010135"}
DOUBTS = {"FN4765-010": ["inferred: Nike SB", "inferred: RPM"], "BA4592-030": ["in doubt: Nike SB"], "BA4592-220": ["in doubt: Nike SB"]}
TERMS = "identifier title alternative type subject creator publisher contributor created available date medium extent spatial isPartOf hasPart isReferencedBy".split()
BESIDES = {"keeper": "crm:P50_has_current_keeper", "note": "skos:note"}                          # two columns that Dublin Core has no term for
MADE_IN_SERIES = "crm:E99_Product_Type"                    # a color is no one bag and no heap of bags: it is what CIDOC CRM calls a product type
VIEWS = (("construction/{}-bag.jpg", "front"), ("construction/{}-back.jpg", "back"), ("construction/{}-badge.jpg", "badge"), ("labels/{}.jpg", "label"), ("labels/{}-composition.jpg", "composition label"), ("labels/{}-care.jpg", "care label"))
PHOTO_TERMS = "identifier title type subject creator format rightsHolder rights".split()


# The research files read the record with scripts. This is the same record as one plain page, for whoever reads without them, searches in the page,
# or wants an address for one record: each field as the record has it, under the names the research files give it.
PLAIN = (
    ("units", "Labels read", "unit", "unit_id", "/research/#/unit/", (("model_name", "Model"), ("colorway_name", "Colourway name"), ("style_code", "Style code"), ("color_suffix", "Colour suffix"), ("production_date", "Production date"), ("factory_code", "Factory"), ("region_labels", "Region labels"), ("label_photo", "Label photograph"), ("label_form_notes", "Form of the label"), ("hangtag", "Hangtag"), ("hangtag_photo", "Hangtag photograph"), ("qr_sticker", "QR sticker"), ("body_material", "Body material"), ("print_motif", "Print motif"), ("modular_attachment", "Modular attachment"), ("molle", "MOLLE"), ("padding", "Padding"), ("hardware", "Hardware"), ("custody", "Custody"), ("condition", "Condition"), ("observed_date", "Observed"), ("first_documented", "First documented"), ("source_ref", "Source"), ("notes", "Notes"))),
    ("codes", "Style codes", "code", "style_code", "/research/#/code/", (("model_name", "Model"), ("status", "Status"), ("release_date", "Release date"), ("release_source_id", "Release source"), ("first_documented", "First documented"), ("first_documented_source_id", "First documented in"), ("color_suffixes_observed", "Suffixes observed"), ("production_dates_observed", "Production dates observed"), ("factories_observed", "Factories observed"), ("unit_count", "Units"), ("witness_unit_ids", "Witnesses"), ("period_assignment", "Period assignment"), ("notes", "Notes"))),
    ("sources", "Sources", "source", "source_id", "/research/#/source/", (("source_type", "Type"), ("publisher", "Publisher"), ("url", "URL"), ("archived_url", "Archived copy"), ("publication_date", "Published"), ("accessed_date", "Accessed"), ("attests", "Attests"), ("style_codes_named", "Style codes named"), ("model_names_named", "Models named"), ("earliest_known_for", "Earliest known for"), ("notes", "Notes"))),
    ("claims", "Claims", "claim", "claim_id", "/research/#/claim/", (("statement", "Statement"), ("claim_type", "Type"), ("status", "Status"), ("evidence_unit_ids", "Units cited"), ("evidence_source_ids", "Sources cited"), ("construction_criterion", "Construction criterion"), ("confidence", "Confidence"), ("raised_date", "Raised"), ("superseded_by", "Superseded by"), ("notes", "Notes"))),
    ("gaps", "Gaps", "gap", "gap_id", "/research/#/gap/", (("gap_type", "Type"), ("span", "Span"), ("description", "What is missing"), ("what_would_close_it", "What would close it"), ("searched_where", "Searched"), ("last_searched", "Last searched"), ("status", "Status"), ("closed_by", "Closed by"))),
)


def records():
    """Every unit, code, source, claim and gap of the record, on one page without scripts."""
    tables = {name: read(f"corpus/rpm-{name}.csv") for name, *_ in PLAIN}
    known = {row[key] for name, _, _, key, _, _ in PLAIN for row in tables[name]}
    at = lambda id_: f"code-{id_}" if re.fullmatch(r"[A-Z]{2}\d{4}", id_) else id_

    def linked(value, folder=""):                          # addresses and the record's own numbers lead somewhere; the rest is the record's text, marks and all
        if folder and os.path.exists(os.path.join(ROOT, "photos", folder, value)):       # the name of a photograph that is kept here leads to the photograph
            return f'<a href="/photos/{folder}/{esc(value)}">{esc(value)}</a>'
        out, last = [], 0
        for m in re.finditer(r"https?://[^\s;,)\]]+|RPM-(?:UNIT|SOURCE|CLAIM|GAP)-\d{3}(?![\w-]|\.\w)", value):      # not the number inside a file's name: RPM-UNIT-003-bag.jpg
            hit = m[0].rstrip(".")
            out.append(esc(value[last:m.start()]))
            out.append(f'<a href="{esc(hit)}" rel="noopener">{esc(hit)}</a>' if hit.startswith("http") else f'<a href="#{hit}">{hit}</a>' if hit in known else hit)
            last = m.start() + len(hit)
        return "".join(out) + esc(value[last:])

    kept = {"label_photo": "labels", "hangtag_photo": "hangtags"}
    gone = lambda name, row: row["status"] if name == "claims" and row["status"] in ("retracted", "superseded") else ""       # a claim that no longer stands

    parts = []
    for name, title, one, key, where, fields in PLAIN:
        rows = "".join(f'<div class="record{" gone" if gone(name, row) else ""}" id="{at(row[key])}"><h3>{esc(row[key])}{f" <b>{gone(name, row)}</b>" if gone(name, row) else ""}</h3><dl>' + "".join(f"<dt>{label}</dt><dd>{linked(row[f], kept.get(f, ''))}</dd>" for f, label in fields if row.get(f))
                       + f'</dl><p><a href="{where}{esc(row[key])}">This {one} in the research files</a></p></div>' for row in tables[name])
        parts.append(f'<section id="{name}"><h2>{title}</h2><p>{count(len(tables[name]), "record")}.</p>{rows}</section>')
    jumps = "".join(f'<a class="button quiet" href="#{name}">{title} <small>{len(tables[name])}</small></a>' for name, title, *_ in PLAIN)
    n = {name: len(rows) for name, rows in tables.items()}
    return f"""<h1 class="tape title"><span>The record,</span> <span>plain</span></h1>
<article class="plain records">
<p class="say">The research files as plain text: {n["units"]} bags whose label has been read, {n["codes"]} style codes, {n["sources"]} sources, {n["claims"]} claims and {n["gaps"]} gaps. This page needs no scripts, and every record on it has an address of its own, such as <a href="#RPM-SOURCE-137">rpmarchive.net/research/records/#RPM-SOURCE-137</a>.</p>
<p class="say">The <a href="/research/">research files</a> show the same records with their photographs, and with what cites what. Two things are not on this page. The old register of before October 2026, whose codes still wait for a bag, is in the research files, and the log of the sessions is with <a href="{REPO}/tree/main/corpus">the data on GitHub</a>. Marks in square brackets are the record’s own: [infer] where something was worked out, [confirm] where it still needs checking, at times with a word on how, as in [confirm in hand]. A claim that no longer stands says so beside its number.</p>
<p class="go">{jumps}</p>
{"".join(parts)}
</article>"""


def dublin_core(bags, units, sources, look):
    """A row for every color, for every bag whose label has been read and for every bag without a code, in as few words as will do. README.md explains the choices, and what a review against museum standards changed on 2026-12-20."""
    by_id, rows = {s["source_id"]: s for s in sources}, []
    inferred = {r["style_code"] for r in read("corpus/rpm-codes.csv") if rough(r["model_name"])}

    def day(value):                                        # as EDTF: a tilde for an estimate, a question mark for a date in doubt
        return clean(value) + ("?" if unsure(value) else "~" if rough(value) else "")

    def subjects(seen, kind):
        shape, seen = (seen or {}).get("shape", "backpack"), seen or {"note": ""}
        return [GETTY[shape], GETTY["flowers"] if kind == "Flowers and leaves" else {"Camo": "camo", "Other prints": "print"}.get(kind, kind.lower()),
                "elephant print" if "elephant print" in seen["note"] else "", {"duffle": "duffle", "waist": "waist pack"}.get(shape) or {"buckles": "buckles", "plates": "panels", "wide": "wide straps", "panel": "panels"}.get(front(seen) if "paint" in seen else "", "")]

    def row(**cells):
        cells = {"creator": "Nike SB", "publisher": "Nike", **cells}
        rows.append([" | ".join(x for x in (v if isinstance(v, list) else [v]) if x) for v in (cells.get(t, "") for t in [*TERMS, *BESIDES])])

    for b in bags:
        unit, seen, first = b["unit"], b["look"], b["first"]
        row(identifier=b["code"], title=f"Nike SB RPM {b['code']}", alternative=" / ".join(b["parts"]), type=MADE_IN_SERIES, subject=subjects(seen, b["kind"]), contributor=b["factory"],
            created=b["made"], available=b["sale"], date=day(first["publication_date"]) if first else "", extent=re.sub(r".*?\b(\d+) ?L\b.*|.*", lambda m: f"{m[1]} L" if m[1] else "", b["model"]),
            isPartOf=b["base"], hasPart=unit["unit_id"] if unit else "", isReferencedBy=sorted(s["source_id"] for s in b["sources"]),
            note=(DOUBTS.get(b["code"]) or ["inferred: RPM"] * (b["base"] in inferred)) + [f"inferred: {s['source_id']}" for s in b["sources"] if b["code"] not in full_codes(s)])
    for u in units:
        b, made_of, (month, year) = next(b for b in bags if b["unit"] is u), re.search(r"composition label: ([^;]+)", u["body_material"]), clean(u["production_date"]).split("/")
        origin = re.search(r"MADE IN CHI(NA)?", u["region_labels"])
        row(identifier=u["unit_id"], title=f"Nike SB RPM {b['code']}", type="PhysicalObject", subject=subjects(b["look"], b["kind"]), contributor=clean(u["factory_code"]), created=f"{year}-{month}",
            medium=re.findall(r"\d+% \w+", made_of[1]) if made_of else "", spatial="China" if origin else "Vietnam" if "MADE IN VIETNAM" in u["region_labels"] else "", isPartOf=b["code"], keeper=owner(u) or "RPM Archive",
            note=(DOUBTS.get(b["code"]) or ["inferred: RPM"] * bool(rough(u["model_name"]))) + ["inferred: China"] * bool(origin and not origin[1]))
    for key, n in NO_CODE.items():
        row(identifier=n["id"], title="Nike SB RPM", alternative=n["also"], type=MADE_IN_SERIES, subject=subjects(look[key], n["color"]), date=day(by_id[n["seen"]]["publication_date"]), extent=n["extent"],
            isReferencedBy=n["sources"], note=n["note"])

    # What would spoil the file for a catalog that reads it stops the build.
    at, wrong, known = {t: i for i, t in enumerate(TERMS)}, [], {r[0] for r in rows} | {b["base"] for b in bags}
    for r in rows:
        wrong += [f"{t} is empty" for t in ("identifier", "title", "type", "creator") if not r[at[t]]] + [f"a working note is left in {v!r}" for v in r if re.search(r"\[(confirm|infer)", v)]
        wrong += [f"{t} is no date: {r[at[t]]}" for t in ("created", "available", "date") if r[at[t]] and not re.fullmatch(r"\d{4}(-(0[1-9]|1[0-2])(-[0-3]\d)?)?[~?]?", r[at[t]])]
        wrong += [f"{r[at[t]]} is not in the file" for t in ("isPartOf", "hasPart") if r[at[t]] and r[at[t]] not in known] + [f"{v} is no source" for v in r[at["isReferencedBy"]].split(" | ") if v and v not in by_id]
        wrong += [f"a stray separator in {v!r}" for v in r if v.count("|") != v.count(" | ")]
    if len({r[0] for r in rows}) < len(rows) or wrong:
        sys.exit("Dublin Core: " + ("; ".join(wrong) or "two rows share an identifier"))
    text = io.StringIO()
    csv.writer(text, lineterminator="\n").writerows([[f"dcterms:{t}" for t in TERMS] + [*BESIDES.values()]] + rows)
    return text.getvalue()


def dublin_core_photos(bags, units):
    """A row for every photograph of a bag whose label has been read: which bag it shows, who took it and whose it is. The smaller copies and the cut-outs made from one are not listed."""
    rows = []
    for u in units:
        b, by = next(b for b in bags if b["unit"] is u), owner(u)
        for path, view in VIEWS:
            path = "photos/" + path.format(u["unit_id"])
            if os.path.exists(os.path.join(ROOT, path)):
                rows.append([f"/{path}", f"{b['code']} {view}", "StillImage", u["unit_id"], by or "RPM Archive", mimetypes.guess_type(path)[0] or "", by or "RPM Archive", "with permission" if by else "all rights reserved"])
        if f"labels/{clean(u['label_photo'])}" != dict((view, path) for path, view in VIEWS)["label"].format(u["unit_id"]) or not os.path.exists(os.path.join(ROOT, "photos/labels", clean(u["label_photo"]))):
            sys.exit(f"Dublin Core: the label photograph of {u['unit_id']} is not where its record says")
    if any(not cell for r in rows for cell in r):
        sys.exit("Dublin Core: a photograph has an empty cell")
    text = io.StringIO()
    csv.writer(text, lineterminator="\n").writerows([[f"dcterms:{t}" for t in PHOTO_TERMS]] + rows)
    return text.getvalue()


# ---------- Everything ----------
def build():
    global VERSION, EXTRAS
    sources, units = read("corpus/rpm-sources.csv"), read("corpus/rpm-units.csv")
    with open(os.path.join(ROOT, "cloth/look.js"), encoding="utf-8") as fh:
        text = fh.read()
    look = json.loads(text[text.index("window.LOOK = ") + 14:text.rindex(";")])
    stamp = 0
    for f in ("site.css", "site.js", "cloth/look.js", "cloth/scene.js"):
        with open(os.path.join(ROOT, f), "rb") as fh:
            for byte in fh.read():
                stamp = (stamp * 131 + byte) % 2 ** 32
    VERSION = f"{stamp:08x}"                               # changes when the files do, so no browser pairs an old copy with a new page

    codes = sorted({c for s in sources for c in full_codes(s)} | {f"{clean(u['style_code'])}-{clean(u['color_suffix'])}" for u in units})
    bags = [read_bag(c, sources, units, look) for c in codes if re.fullmatch(r"[A-Z]{2}\d{4}-\d{3}", c)]
    missing = [c for c in look if re.fullmatch(r"[A-Z]{2}\d{4}-\d{3}", c) and c not in codes]      # a name without a code is a bag known from a photograph alone, for the history
    if missing:
        sys.exit(f"cloth/look.js draws bags the corpus does not have: {missing}")
    wall = sorted((b for b in bags if b["look"]), key=lambda b: (KINDS.index(b["kind"]), 0 if b["look"].get("photo") else 1 + shade(b["look"]["ground"]), b["code"]))
    by_code = {b["code"]: b for b in bags}
    models = {}
    for b in bags:
        models.setdefault(b["base"], []).append(b)
    for b in bags:
        b["kin"], b["all"] = len(models[b["base"]]), len(bags)
    pages_dir = os.path.join(ROOT, "pages")
    load = lambda f: open(os.path.join(pages_dir, f), encoding="utf-8").read()
    texts = json.loads(load("models.json"))               # a line for every model; for one with more to say, a few
    EXTRAS = {base: t for base, t in texts.items() if isinstance(t, dict)}
    texts = {base: t["text"] if isinstance(t, dict) else t for base, t in texts.items()}
    for b in bags:                                         # sources that bear on a bag without printing its code, and what they show
        b["besides"] = [(next(s for s in sources if s["source_id"] == id_), what) for id_, what in EXTRAS.get(b["base"], {}).get("besides", {}).items()]
    codes_ = read("corpus/rpm-codes.csv")
    for base in models:
        if base not in texts:
            sys.exit(f"pages/models.json has no line for {base}")
        for b in models[base]:
            b["called"] = called(base, codes_, texts)

    def kin(kind):
        return [b for b in wall if b["kind"] == kind]

    def group(title, text_, shown, cls=""):
        return f'<li class="mark"><h2{cls and f" class={chr(34)}{cls}{chr(34)}"}>{title}</h2><p>{text_}</p>{cloths(shown)}</li>'

    everything = []
    for kind in KINDS:
        here, rest = kin(kind), [b for b in bags if b["look"] is None and b["kind"] == kind]
        if here or rest:
            everything.append(group(esc(kind), f"{count(len(here) + len(rest), 'bag')}.", here, "long" if len(kind) > 6 else "") + "".join(tile(b) for b in here + rest))

    everything = "".join(everything).replace(' loading="lazy"', "", 4)     # the first few are on screen at once

    words = {
        "colors": str(len(bags)), "colors-said": said(len(bags)).capitalize(), "models": str(len(models)), "drawn": str(len(wall)), "held": said(sum(bool(b["unit"]) and not owner(b["unit"]) for b in bags)), "unseen": str(len(bags) - len(wall)), "send": send_link(), "github": github_link(), "repo": REPO, "keeper": KEEPER,
        "write": f": {WRITE}" if MAIL else ".", "write-button": f'<a class="button" href="mailto:{MAIL}">{MAIL}</a>' if MAIL else "",
        "wall": everything, "icon-find": icon("find"), "icon-on": icon("on"),
        "n5403": str(len(models["BA5403"])), "y2019": str(sum(b["when"][:4] == "2019" for b in bags)),
        "wide": str(sum(1 for b in wall if front(b["look"]) == "wide")), "rack": home.rack(bags), "years": years(bags).replace(" ", "&nbsp;"),
    }

    def fill(text_, **more):
        def put(m):
            key, arg = m[1], m[2]
            if key == "tile":
                code, _, line = arg.partition("|")
                return tile(by_code[code], line, "div")
            if key in ("photo", "year"):
                return getattr(home, key)(arg)
            if key == "name":
                return home.names(by_code[arg])
            if key == "coat":
                return coat(by_code.get(arg) or {"look": look[arg]})
            if key == "still":
                return still(by_code[arg])
            if key == "codes":                             # the models that wear a front, each with its number of colors; the ones known best first
                on = {base: [b for b in kin_ if b["look"] and front(b["look"]) == arg.split("|")[0]] for base, kin_ in models.items()}
                print_ = {"BA2037", "BA2449"}              # buckles with elephant print, and without
                on = {base: kin_ for base, kin_ in on.items() if kin_ and ("|" not in arg or (base in print_) == (arg.split("|")[1] == "print"))}
                return "".join(f'<li><a href="/bags/{base if len(models[base]) > 1 else models[base][0]["code"]}/">{base}</a> <span>{count(len(models[base]), "color")}</span></li>' for base in sorted(on, key=lambda m: (-len(models[m]), m)))
            if key == "row":
                return "".join(tile(by_code[c.strip()]) for c in arg.split(","))
            if key in more:
                return more[key]
            if key in words:
                return words[key]
            sys.exit(f"pages/: nothing to put in {{{{{key}}}}}")
        def hung(m):                                       # a bag on a wall of the history carries the same label as on its own page
            key = m[2]
            return m[1] + f'<a class="tab" href="{f"/bags/{key}/" if key in by_code else "/about/#drawings"}">{how(look.get(key))}</a>'
        return re.sub(r'(<section class="era"[^>]*data-wall="([^"]+)"[^>]*>)', hung, re.sub(r"\{\{([\w-]+)(?::([^}]*))?\}\}", put, text_))

    out = {}
    home_ = fill(load("home.html"))
    site = {"@context": "https://schema.org", "@type": "WebSite", "name": "RPM Archive", "alternateName": "Nike SB RPM Archive", "url": SITE + "/", "creator": {"@type": "Person", "name": KEEPER, "url": SITE + "/about/"}, "potentialAction": {"@type": "SearchAction", "target": SITE + "/bags/?q={q}", "query-input": "required name=q"}}
    # addresses from before every page had its own
    old = """
    <script>(f => { f(); addEventListener('hashchange', f); })(() => { const h = location.hash; if (!/^#\\/./.test(h)) return; const [v, id = ''] = h.slice(2).split('/'), code = decodeURIComponent(id).toUpperCase(); location.replace(/^(code|bag|record|legacy)$/.test(v) && code ? `/bags/${code}/` : v === 'unit' ? '/bags/BA2037-089/' : /^essay/.test(v) ? '/essay/' : /^(claim|source|gap|intro|method)/.test(v) ? '/research/' + h : v === 'rpm' ? '/#rpm' : '/bags/'); })</script>"""
    out["index.html"] = page("", "RPM Archive: Nike SB RPM backpack history", "An independent visual archive of the Nike SB RPM backpack: its construction, its colors and how it changed, from 2007 on.", home_, data=site, extra=f'\n    <meta name="google-site-verification" content="{GOOGLE}">' + home.head() + old, cls="home", picture_=home.SHARE)
    out["bags/index.html"] = page("bags/", f"Nike SB RPM backpack: all {len(bags)} colors found so far | RPM Archive", f"All {len(bags)} colors of the Nike SB RPM found so far. Browse them by color, model or year, or search by the code on the label.", fill(load("bags.html")), here="bags", cls="collection", data={"@context": "https://schema.org", "@type": "CollectionPage", "name": "The bags", "url": SITE + "/bags/"})
    out["history/index.html"] = page("history/", "How the Nike SB RPM backpack changed, 2006 to 2023 | RPM Archive", "Buckles, panels, wide straps: the story of the Nike SB RPM backpack, told from labels, catalogs and old shop pages. Where the trail goes cold, it says so.", fill(load("history.html")), here="history", cls="history")
    out["essay/index.html"] = page("essay/", "Nike SB RPM Year Zero: The oldest bag with a date (BA2037) | RPM Archive", f"An essay by {KEEPER}: what the labels sewn into two backpacks of 2007 show about the first Nike SB RPM, and what they cannot.", fill(load("essay.html")), here="essay", cls="essays", extra=SERIF)
    out["essay/first-edition/index.html"] = page("essay/first-edition/", "Nike SB RPM Year Zero, first edition, January 2026 | RPM Archive", "The first edition of the Year Zero essay by T. Segal, word for word, with notes on what has been found since.", fill(load("essay-first.html"), essay=annotate(load("essay-01.html"), json.loads(load("essay-01-notes.json")))), cls="essays", index=False, extra=SERIF)      # kept for the record; a search should find the second
    out["which/index.html"] = page("which/", "Which Nike SB RPM backpack do I have? | RPM Archive", "Read the code on the label inside, or look at the straps on the front. And short answers: how old, how big, RPM or RPM 2.0, and whether it is still made.", fill(load("which.html")), cls="which", picture_=("/photos/share-which.jpg", "The white label inside a navy Nike SB backpack, on its yellow lining: BA4592 462, 082014 ESM") if os.path.exists(os.path.join(ROOT, "photos/share-which.jpg")) else None)
    out["about/index.html"] = page("about/", "About the RPM Archive", f"Who is behind the RPM Archive, how to get in touch, and how to read its labels, dates and drawings. By {KEEPER}, who skates and collects these bags.", fill(load("about.html")), here="about", cls="about")
    out["research/records/index.html"] = page("research/records/", "Nike SB RPM research files on one plain page: sources, claims, labels | RPM Archive", "Every source, claim, style code and label in the RPM Archive’s research files as plain text: readable without scripts, with an address for each record.", records(), cls="plain-records", data={"@context": "https://schema.org", "@type": "Dataset", "name": "Nike SB RPM Archive: the record on one plain page", "description": "The research record of the RPM Archive, an independent archive of the Nike SB RPM backpack, as plain text: every bag whose label has been read, every style code, source, claim and gap, each with an address of its own. Marks in square brackets are the record’s own: [infer] where something was worked out, [confirm] where it still needs checking.", "url": SITE + "/research/records/", "isBasedOn": SITE + "/research/", "creator": {"@type": "Person", "name": KEEPER, "url": SITE + "/about/"}})
    out["404.html"] = page("404.html", "Nothing hangs here | RPM Archive", "This address has no page.", fill(load("404.html")), index=False, cls="lost")
    for b in bags:
        out[f'bags/{b["code"]}/index.html'] = bag_page(b, bags, wall, models)
    for base, kin_ in models.items():
        out[f"bags/{base}/index.html"] = model_page(base, kin_, wall, texts) if len(kin_) > 1 else moved(f'/bags/{kin_[0]["code"]}/', kin_[0]["code"])

    for old_, now in WAS.items():
        out[f"bags/{old_}/index.html"] = moved(f"/bags/{now}/", now)

    public = []
    for b in bags:
        item = {"code": b["code"], "parts": b["parts"], "kind": b["kind"], "when": b["when"], "told": b["told"]}
        item["words"] = " ".join(x for x in [b["model"], b["full"], FRONTS[front(b["look"])][1] if front(b["look"]) else "", re.sub(r",? (?:but )?without [^.,]*", "", texts[b["base"]]) if len(models[b["base"]]) == 1 or b["unit"] else ""] if x)   # what a model lacks is not a word to find it by
        public.append(item)
    out["bags.js"] = "/* Written by scripts/build.py from corpus/. What the search and the walls need to know of each bag. */\nwindow.BAGS = [\n" + ",\n".join(json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in public) + f"\n];\nwindow.MODELS = {json.dumps({m: {'text': texts[m], 'years': years(k), 'n': len(k)} for m, k in models.items()}, ensure_ascii=False, separators=(',', ':'))};\nwindow.WAS = {json.dumps(WAS)};\nwindow.KINDS = {json.dumps(KINDS)};\nwindow.WALL = {json.dumps([b['code'] for b in wall])};\n"
    real = ["", "bags/", "which/", "history/", "essay/", "about/", "research/", "research/records/"] + [f"bags/{m}/" for m, k in models.items() if len(k) > 1] + [f'bags/{b["code"]}/' for b in bags]
    def shows(path):
        """The pictures of a page, for whoever searches among pictures: the bag as it hangs there, and the archive's own photographs of it and its label."""
        bag, first_ = by_code.get(path[5:-1]), {"": [home.SHARE[0]], "which/": ["/photos/home/label-navy-920.webp"]}
        own = [f"/photos/web/{bag['unit']['unit_id']}-{view}.jpg" for view in ("bag", "back", "badge", "label", "composition")] if bag and bag["unit"] else []
        return first_.get(path, []) + ([f"/pictures/{bag['code']}.webp"] if bag and bag["look"] else []) + [p for p in own if os.path.exists(os.path.join(ROOT, p[1:]))]

    out["sitemap.xml"] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + "".join(f"  <url><loc>{SITE}/{p}</loc>{''.join(f'<image:image><image:loc>{SITE}{i}</image:loc></image:image>' for i in shows(p))}</url>\n" for p in real) + "</urlset>\n"
    out["research/dublin-core.csv"] = dublin_core(bags, units, sources, look)
    out["research/dublin-core-photos.csv"] = dublin_core_photos(bags, units)
    out["robots.txt"] = f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n"
    return out, bags


def main():
    check = "--check" in sys.argv[1:]
    out, bags = build()
    stale = []
    for path, text in out.items():
        full = os.path.join(ROOT, path)
        old = open(full, encoding="utf-8").read() if os.path.exists(full) else None
        if old != text:
            stale.append(path)
            if not check:
                os.makedirs(os.path.dirname(full), exist_ok=True)
                with open(full, "w", encoding="utf-8") as fh:
                    fh.write(text)
    # pages of bags that have left the record
    extra = [d for d in sorted(os.listdir(os.path.join(ROOT, "bags"))) if os.path.isdir(os.path.join(ROOT, "bags", d)) and f"bags/{d}/index.html" not in out] if os.path.isdir(os.path.join(ROOT, "bags")) else []
    for d in extra:
        stale.append(f"bags/{d}/")
        if not check:
            shutil.rmtree(os.path.join(ROOT, "bags", d))
    unpictured = [b["code"] for b in bags if not os.path.exists(os.path.join(ROOT, "pictures", b["code"] + ".webp"))]
    if unpictured:
        print(f"no picture yet for {', '.join(unpictured)}: run  node scripts/draw.js  (the site draws them itself meanwhile)")
    if check and stale:
        print(f"{len(stale)} pages are out of date, for example {', '.join(stale[:4])}. Run  python3 scripts/build.py")
        return 1
    print(f"{len(out)} files for {len(bags)} bags: {'up to date' if check or not stale else str(len(stale)) + ' written'}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
