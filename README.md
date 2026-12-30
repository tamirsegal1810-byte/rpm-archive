# Nike SB RPM Archive

Every color of the Nike SB RPM backpack found so far, each on a wall of its own, and the record it all rests on: interior labels, construction, and dated sources.

**Site:** [rpmarchive.net](https://rpmarchive.net)

Kept by Tamir Segal. The collecting, the label readings and the rulings are his; the site is built with Claude.

The site has two halves. The **exhibition** is for everyone: the bags, how to find yours by the code on its label, and how the RPM changed. The **research files** hold the record behind it: units, sources, claims and gaps. The exhibition is written out from the same files the research pages read, so the two cannot drift apart as long as `scripts/build.py` is run after a change.

## Changing something

```bash
python3 scripts/check_corpus.py   # is the record in order? schemas, ids, references, public-witness rule
python3 scripts/build.py          # writes the pages again from the record and the texts (Python alone, nothing to install)
node scripts/draw.js BA5403-010   # only if a bag is new or looks different: draws its pictures again (needs Playwright)
node scripts/home_pictures.js rail rack BA5403-010   # then too: this bag by itself, and the rack on the home page (build.py says when it is due)
node scripts/test_site.js         # walks through the whole site in a browser and says what does not work (needs Playwright)
python3 -m http.server            # to look at it: http://localhost:8000
```

Then commit everything, the written pages too, and push to `main`: GitHub Pages puts it online within a minute or two. Commits are made in the owner's name, `tamirsegal1810-byte`, with Claude as co-author where it did the work. Nothing on the way to the visitor needs a build service.

| To change | Edit |
|---|---|
| A fact about a bag | `corpus/` (see below), then run `build.py` |
| What a bag looks like, its wall, its one-line note | `cloth/look.js`, then `build.py` and `draw.js` |
| The words on the home, which, history, essay and about pages, the line for each model | `pages/`, then `build.py` |
| What a bag is called in the title of its page | The model name in `corpus/rpm-codes.csv`: "Nike SB RPM backpack" where a source prints RPM, "Nike SB backpack" where RPM is inferred. Another name goes into `pages/models.json` as `called`. Then `build.py` |
| The home page: its photographs | the table `PHOTOS` in `scripts/home_pictures.js` (which photograph, which part of it, and what evens out its light), then `node scripts/home_pictures.js photos` and `build.py`. `scripts/light.py` says what the words of the light mean (needs opencv-python, numpy and Pillow). The words and the order are in `pages/home.html` |
| The cover: its two halves, and the heights at which they meet | `scripts/cover.py` (needs opencv-python, numpy and scipy), then `node scripts/home_pictures.js photos` and `build.py`. The color behind each half is in `home.css`, at `.half` |
| The cover's photographs as AVIF | nothing by hand: the same command calls `scripts/avif.py` (needs Pillow 11.3 or later; without it the pages do with the WebP files) |
| The home page: type, color, layout | `home.css`. Why it looks as it does: `docs/creative-direction.md` |
| The home page: how the bag opens, the rack, the board | `home.js`; what `build.py` puts into the page is in `scripts/home.py` |
| The home page: the rack | nothing by hand: `node scripts/home_pictures.js rail rack` makes a picture of every bag there is (`build.py` says when it is due). `scripts/hang.py` puts the lamp over the drawn ones and cuts the paper for the ones without a photo (needs opencv-python, numpy and Pillow 11.3 or later) |
| The cloth of the straps on the home page | `scripts/webbing.py`, which writes `cloth/webbing.webp`, and the first lines of `home.css` |
| The record on one plain page, `/research/records/` | nothing by hand: `build.py` writes it from `corpus/`, field by field as the record has it (`PLAIN` and `records()` in `scripts/build.py`). It holds the units, codes, sources, claims and gaps, not the session log and not `legacy/catalog.csv` |
| The letters woven into the straps | `scripts/weave_letters.py`, which writes `fonts/rpm-webbing.woff2` (needs fontTools and brotli) |
| The picture that a link shows | nothing by hand: `node scripts/home_pictures.js share` takes it off the top of the home page. A bag's own page has its own, in `pictures/share/` |
| The icon in a browser’s tab and on a phone’s home screen | `icon.svg`, then `node scripts/home_pictures.js icons` |
| Who keeps the archive, and the address for messages | `KEEPER` and `MAIL` in `scripts/build.py` (`""` for the address takes it off every page); the words about him are in `pages/home.html` and `pages/about.html` |
| The bag beside the essay | `ZERO` in `scripts/draw.js`, then `node scripts/draw.js essay`, which writes `pictures/zero-*.webp` |
| Who counts the visits | `COUNTER` in `scripts/build.py`: the code at goatcounter.com (`""` takes the counter off). `research/index.html` has the line written in by hand. The sentence about it is in `pages/about.html` |
| Type, color, spacing | `site.css`; the sizes are each set once, at the top |
| What moves, the search, the filters | `site.js` |
| How a bag is drawn | `cloth/scene.js` |

Never edit `index.html`, `404.html`, `bags.js`, `sitemap.xml`, `robots.txt`, the two `research/dublin-core` files or anything in `bags/`, `which/`, `history/`, `essay/`, `about/` or `research/records/`: `build.py` writes them and would undo it.

## How the record is organised

Evidence and argument are kept in separate files. A bag is recorded once, as what was observed; anything argued about it (its date, its period, its place in a sequence) lives in a claim that cites it.

| File | One row per | What it holds |
|---|---|---|
| `corpus/rpm-units.csv` | physical bag | Witness record transcribed from the interior label, plus construction and custody. `unit_id` is `RPM-UNIT-NNN`. |
| `corpus/rpm-codes.csv` | base style code (e.g. `BA2037`) | Code register, aggregated from units. A code enters only when a unit carries a label photograph (`attested`) or a dated source reports it (`reported`). |
| `corpus/rpm-sources.csv` | document, dated where a date could be read | Nike's own pages, shop pages, period media, catalogues, listings. `RPM-SOURCE-NNN`. |
| `corpus/rpm-claims.csv` | argument | Dating, periodisation, sequence, attribution. Cites `unit_id`s; a claim that cites none is `speculative`. Retracted claims stay. `RPM-CLAIM-NNN`. |
| `corpus/rpm-gaps.csv` | documented absence | What is missing, what would close it, where it has been searched, when. `RPM-GAP-NNN`. |
| `corpus/rpm-sessions.csv` | work session | Session log; `next_action` is the load-bearing field. |
| `legacy/catalog.csv` | style code | The catalog published before 1 October 2026. Not corpus: nothing in it is backed by a logged unit. Where a source now reports the code, `corpus_note` says so. A row leaves when its first unit is logged. |

The column sets are the canonical schemas from the project's intake system. These repository files are the canonical corpus; the header-only copies in the Drive folder `01-corpus` are retired (a note there points here). Photographs stay in Drive. Leave a field empty when it was not read; write `[confirm]` for a field still to be read and `[infer]` for one taken from context. Both markers are meant to stay in place. The exhibition pages do not show them and say the same in words (a date marked `[infer]` is given as “around”); the research files and the plain record page show the markers themselves.

The three dates never share a column: `production_date` (from the label, on the unit), `release_date` (from a dated source, on the code), `first_documented` (earliest dated mention).

## Dublin Core

Two files hold the archive in the form libraries and museums exchange: `research/dublin-core.csv` for the bags and `research/dublin-core-photos.csv` for their photographs. `scripts/build.py` writes them anew from the record every time, and stops if a cell would spoil them, so they are never edited by hand. Open them as text: spreadsheet programs rewrite the dates.

Their values are codes, digits and single words. What they stand for in the file of the bags:

| Column | Value |
|---|---|
| `identifier` | `BA5403-020`, a color. `RPM-UNIT-005`, one bag whose label has been read. `RPM-NOCODE-001`, a bag whose code is not known (`NO_CODE` in `build.py`) |
| `title`, `alternative` | The code, whose last three digits are the color; the color by its name |
| `type` | `crm:E99_Product_Type` for a color: in CIDOC CRM, the model that museums share, the pattern to which a series of like things is made. `PhysicalObject` for one bag. Dublin Core wants one row per thing, and a color is not one particular bag |
| `subject` | The kind of bag, by its number in Getty's Art & Architecture Thesaurus: `aat:300046216` knapsacks, `aat:300198924` duffel bags, `aat:300375359` fanny packs. Then its color or pattern (`aat:300010135` is floral patterns) and its front |
| `creator`, `publisher`, `contributor` | The label, the company, the factory |
| `created`, `available`, `date` | The month on a label or hangtag, for a color the one found on a bag of it; the first day of sale in Nike's US online store; the first dated page that shows or names it. Many colors have two of the three, so they are kept apart. Written as EDTF: `2016~` is an estimate |
| `medium`, `spatial` | With single bags alone: materials and country from the label |
| `extent` | Its size, where a source gives it |
| `isPartOf`, `hasPart` | A bag belongs to its color, a color to its model |
| `isReferencedBy` | The sources that show or name it |
| `crm:P50_has_current_keeper` | With single bags alone: who holds the bag, the archive or a reader by their handle |
| `skos:note` | What is `inferred`, `in doubt` or `perhaps` so. A source is inferred when it does not name the code in full |

The file of the photographs has a row for each photograph of a bag whose label has been read. The smaller copies and the cut-outs made from one are not listed. Nor are photographs on other sites: each bag's page links to those.

| Column | Value |
|---|---|
| `identifier` | Where the photograph is on the site |
| `title` | The code of the bag and the view: front, back, label, composition label |
| `type`, `format` | `StillImage`, and the kind of file |
| `subject` | The bag it shows |
| `creator` | Who took it |
| `rightsHolder`, `rights` | Whose it is, and how the archive comes to show it: `all rights reserved` for its own, `with permission` for a reader's |

The columns are [DCMI Metadata Terms](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/), but for two: `skos:note`, and `crm:P50_has_current_keeper` from [CIDOC CRM](https://cidoc-crm.org/). Several values in a cell are separated by ` | `, and an empty cell means that nothing is known. When a photograph was taken is not known for any of them yet, so there is no column for it. An identifier leads to its page: `/bags/BA5403-020/`, `/research/#/unit/RPM-UNIT-005`, `/research/#/source/RPM-SOURCE-124`.

On 20 December 2026 the first file was checked against what museums do: Getty's crosswalk from its cataloging standards to Dublin Core, CIDOC CRM and Spectrum. Three things in it were wrong, and were changed. A color had the type `Collection`, which is a gathering of things and not a design. `provenance`, which is the history of a thing's owners, held the name of its present holder. And `rights` spoke of photographs in rows that describe bags, so the photographs got a file of their own.

## The site

| Address | Page |
|---|---|
| `/` | The black and the tan bag of 2007, which open on a rack with every color; a board to scale under the straps, the four fronts, close-ups, linings, two catalog pages, an open question, the collector, and the ways on. Has its own style and script (`home.css`, `home.js`) |
| `/bags/` | All of them, hung by color, model or year, and narrowed by a word or a code. `/bags/?color=blue`, `?model=BA5403`, `?year=2019`, `?q=camo` open it that way |
| `/bags/BA5403-333/` | One bag: what is known of it, where that comes from, links to photos of the real one, its relatives |
| `/bags/BA5403/` | One model |
| `/which/` | Which RPM is it? By the label, by the straps, and short answers to what people ask |
| `/history/` | How the RPM changed, 2006 to 2023 |
| `/essay/` | The Year Zero essay, second edition |
| `/essay/first-edition/` | The essay as first published, with notes on what has been found since. Not in the sitemap: a search should find the second edition |
| `/about/` | Who is behind the archive, how to get in touch, how to read a label, a date and a drawing, what is in and what is not, corrections, the rights |
| `/research/` | The research files. `/research/#/claim/RPM-CLAIM-001`, `#/source/...`, `#/unit/...`, `#/code/...`, `#/gaps`, `#/sources` |
| `/research/records/` | The same record on one plain page, without scripts: `/research/records/#RPM-SOURCE-137`, `#RPM-CLAIM-028`, `#RPM-UNIT-003`, `#code-BA4592`, `#RPM-GAP-001` |

The addresses of the earlier versions (`/#/code/BA5403-333`, `/#/claim/...`) lead to the same things at their new place.

`/research/` is the scholarly version of the site as published on 18 December 2026 (commit `67e7b02`), frozen, and always in its Scholarly mode. It reads the CSV files itself, so a change there shows at once, before `build.py`.

What `build.py` works out for itself:

- **A bag** is any full style code in `style_codes_named` without a marker, or a logged unit. With an entry in `cloth/look.js` it is drawn; without one it hangs as a dashed outline, "no photo yet".
- **Its name** is Nike's own wording first, then a shop's. "Sold as" never comes from a resale listing: a seller's title is not what the bag was sold as.
- **Its date** is the first of these it has: "Made" (a unit's label, or a hangtag quoted in `attests` as `made 02/2014, factory ESM`), "On sale" (the date in a Nike page's `attests`), "First seen" (the earliest dated page). A date marked `[infer]` is given as "around"; one marked `[confirm]` is not used; nor is the date of a resale listing, unless it is the date of a buyer's review, which shows that the bag was around by then.
- **The photos** are links to the shop's own. Only photographs of logged units are shown. The one exception is the home page, which hangs three bags in hand whose labels have not been read yet (`photos/construction/green-camo-*`, `spotted-camo-*`, `desert-camo-*`); it gives no code for them. When a label is read, log the unit and give its cut-outs the name of the unit.

The bags are drawn, not photographed, all but logged units. `cloth/scene.js` draws the painted wall, the number cut from the bag's cloth and the bag itself as one lit scene; the kinds of front (`buckles`, `plates`, which are straps with a stitched panel, `panel`, which has one such strap over a wide one with a patch, and wide straps) follow the photographs. `pictures/` holds stills of the same scene, for the walls of bags, for shared links, for paper, and for browsers without scripts. What stands still is drawn as fine as the screen can show, and each point of a drawn bag is looked at two to four times, so that no edge inside it shows steps; what moves is drawn coarser. Where the browser cannot light the scene, the page draws a flat version. The exhibition uses no framework, loads nothing from other servers, and can be read in full without scripts.

Label photographs go in `photos/labels/`, hangtags in `photos/hangtags/`, with the file named after the unit (`RPM-UNIT-001.jpg`), and whole-bag photographs in `photos/construction/`, with two cut-outs, `<unit_id>-cutout.webp` and, for the research files alone, a brighter `-cutout-lit.webp` (873 × 1500, the handle in the middle of the upper edge; the first is named in `cloth/look.js` as `photo`). A cut-out's light is set for the wall and may differ from its photograph's: the bag's page says so in general, and `held` in `cloth/look.js` says whatever else was done to it. `photos/web/` holds lighter copies for the pages: `<unit_id>-bag.jpg`, `<unit_id>-back.jpg` if there is a back view (the larger one goes in `photos/construction/`), `<unit_id>-badge.jpg` if a mark on the bag deserves a photograph of its own (1060 × 956, like the label; the whole one goes in `photos/construction/`), each 640 wide with a second one of 1000 beside it (`<unit_id>-bag-1000.jpg`) for sharp screens, `<unit_id>-label.jpg` (the label cropped to the shape of 530 × 478 and turned upright, as large as the photograph holds, up to 1060 wide), `<unit_id>-composition.jpg` (the materials label in the same frame, where the bag itself is not photographed), `<unit_id>-label-whole.jpg` (the whole photograph turned upright), `<unit_id>-code.jpg` (its two code lines alone, for the essay) and the two cut-outs for phones. A code counts as `attested` only when a witness unit's label photograph is published here. Full-resolution originals stay in Drive.

`CITATION.cff` gives GitHub its "Cite this repository" entry.

## Logging a unit

1. Photograph the interior label (and hangtag, if present). Put the label crop in `photos/labels/<unit_id>.jpg`.
2. Add one row to `corpus/rpm-units.csv`: label fields first, in the fixed reading order, then construction. Declare custody.
   A bag somebody else holds and photographs is `observed_thirdparty`. Ask first whether the archive may show the pictures, and under what name. Begin `notes` with `Owner and photographer: <name>.`: the site then says whose bag and whose photographs they are. Cut away the room around it, in every picture that shows one.
   Every picture in `pictures/` carries a small label of its own, Photograph, Drawing or Outline, so that a drawing cannot pass for a photograph once the file leaves its page. `scripts/draw.js` puts it there.
   If there are photographs of the label and none of the bag, write `Label only: no photograph of the whole bag.` in `notes`: the bag stays a drawing, and the site says so.
3. If this is the first photographed unit of its code, add or update the code's row in `corpus/rpm-codes.csv`.
4. If the code was in `legacy/catalog.csv`, delete that row. If the bag went by another number here before its label was read, add the old number to `WAS` in `scripts/build.py`: its address and a search for it then lead to the right one.
5. Add a session row.
6. Give it a wall in `cloth/look.js`, and a line in `pages/models.json` if its base code is new. Sources that bear on it without printing its code go there under `besides`, with what they show. The wall takes its cut-out as `photo`, how far the bag and its longest strap hang down in it as `reach`, and the cloth and webbing of its number read off the photograph.
7. Run `python3 scripts/build.py`, and `node scripts/draw.js <code>` for its pictures, `node scripts/home_pictures.js rail rack <code>` to hang it on the home page, and `build.py` once more.

## Adding a reported colourway

A bag known from a page, not from a logged unit, enters through its source. No file lists colourways; the site reads them out of `corpus/rpm-sources.csv`. The RPM that Nike sells as Nike Sportswear (BA5971, FD7544) stays out, even where a shop calls it SB.

1. Add one source row per page, with the full code in `style_codes_named` (`BA5403-333`). A code marked `[confirm]` does not appear on the site until the reading is settled.
2. For a shop or resale page, put the colourway in brackets after the model name in `model_names_named`: `Nike SB RPM (noble green/noble green/midnight navy)`. If it shows the bag, end `notes` with `front: <image address> back: <image address>`, or with the front alone if that is all it has. The site links to those photographs and does not copy them: they belong to the seller. If they can't be linked one by one, write `Photographs on the page.` and the site links to the page.
3. For a Nike page (`manufacturer_page`), list each colourway in `attests` as `333 Noble Green/Noble Green/Midnight Navy (2021-10-14)`: suffix, colourway and, if the page gives it, the start of online sale. Photographs the page names go at the end of `notes`, with the suffix before each pair: `216 front: <image address> back: <image address>; 223 front: ...`. Where a shop page also has both sides, the site links to the shop's. A date that looks like a placeholder takes a flag, `(2019-01-01 [confirm])`, and the site then passes over it. If only the archived address of a Nike page could be read, not the page, write `Address only` in `notes`, give the `archived_url`, and leave the colourway `[confirm]` in `attests`: the address establishes the code and the capture date, nothing more. A catalogue that Nike printed for its dealers (`manufacturer_catalogue`) is entered the same way, with the season first in `attests` (`Fall 2015 ...`) and the date printed on it as `publication_date`; if none is printed, the month it gives for delivery, marked `[infer]`. Say in `notes` where the copy comes from: Nike wrote it, someone else posted it.
4. For a page that shows the colourway but prints no style code, mark the code `[infer]` (`BA5403-013 [infer]`) and say in `earliest_known_for` how it was matched: `BA5403-013 (by barcode, not by code)`, `(by photograph, not by code)` or `(by name, not by code)`: the name of the color, if a page that prints the code has the same one. Such a page can date the colourway but cannot establish the code, so another source must print it. For a barcode, write `Barcode 194501138154` in the notes of both; the check script compares them.
   So does a reader's photograph of a bag whose label has not been found (`reader_photograph`, with the reader first in `publisher`: `officerbradswerve, on Reddit`). The bag's page then says whose photographs the drawing goes by. Its date is that of the post, and the site does not take it for the bag's. Once the label is read, log the unit.
5. Add the base code to `corpus/rpm-codes.csv` as `reported`, and a claim that cites the source.
6. To draw it, read the colors off the linked photographs and add an entry to `cloth/look.js`, where every setting is explained at the top: `front` is what crosses the front (`buckles`, `plates`, `panel`, or wide straps if left out), `ground` the cloth, `straps` the webbing from the top down, `thread` its stitching, `kind` the group it hangs in, `paint` the color of its wall and `note` a line on what you see. The maker's patch is drawn as a plain bar, never the logo. Without an entry the bag hangs as an outline, and on the home page as a paper pattern; give its color group in `UNSEEN` in `scripts/build.py`. A new base code needs a line in `pages/models.json`.
7. Run `python3 scripts/build.py`, and `node scripts/draw.js <code>` for its pictures, `node scripts/home_pictures.js rail rack <code>` to hang it on the home page, and `build.py` once more.

## Keeping a source

Shop pages disappear, so every source should have a copy at the Internet Archive.

1. Look the address up at `web.archive.org`. The oldest good copy is the best one: if it is older than the date in the row, it is also the new `publication_date`, with a word on that in `notes`.
2. If there is none, ask for one at `web.archive.org/save`. No account is needed.
3. Open the copy. It counts only if it shows the bag: some sites hand the archive a page that asks whether it is human, or send it on to their front page. Then put its address in `archived_url`.
4. A copy of a page often lacks the photographs. Ask for those separately, by the addresses after `front:` and `back:`. Once all of them are in, write `Photographs kept by the Internet Archive (2026-12-19).` in `notes`, before `front:`, and the bag's page links to the copies too.

What could not be copied is listed in the session row of the day.

## Barcodes and hangtags

A barcode database (`barcode_database`) is entered like a shop page, dated by the earliest shop price it keeps. A hangtag or a label read from a seller's photograph goes in the `attests` (`Its label is photographed and legible: BA4592 321, made 02/2013, factory ESM.`) and `notes` (`Photograph of the label: <address> .`) of its source; it is not counted under `production_dates_observed`, which belongs to logged units.

When a unit with that code is logged, its page stays at the same address and takes the unit's label, date and photographs.

## Other files

| Path | What it is |
|---|---|
| `cloth/` | How each bag looks (`look.js`), the scene that draws it (`scene.js`), the prints, the webbing and the nylon. Illustrations, not photographs. |
| `pictures/` | Stills of every bag, written by `scripts/draw.js`; `pictures/share/` is what a shared link shows, `zero-*.webp` the bag beside the essay. `pictures/rail/` has every bag by itself with nothing behind it, and `pictures/rack/` the same bags small, for the rack of the home page, and the four years cut from cloth, both written by `scripts/home_pictures.js`. |
| `photos/cover/` | The two halves of the cover, upright and level, without the rooms behind them. Written by `scripts/cover.py` from the photographs in `photos/construction/`; never edit them. |
| `photos/home/` | The photographs on the home page: crops of the ones in `photos/construction/`, `photos/cover/` and `photos/labels/`, in the sizes the page asks for and in one light, and `pictures.json`, which says where each was cut and what evened out its light. Written by `scripts/home_pictures.js`; never edit them. |
| `photos/share-home.jpg`, `photos/share.jpg` | The picture shown when a link is shared: the first for the home page and every page that has none of its own, the second for the research files. |
| `fonts/` | Archivo, Source Serif 4 and Chivo Mono, cut down to the letters the pages may need, and RPM Webbing, woven from Archivo by `scripts/weave_letters.py`, with their licenses (SIL Open Font License; RPM Webbing stays under Archivo's). |
| `docs/year-zero-notes-2026-01.md` | Old notes behind the first edition of the Year Zero essay (January 2026), kept word for word under a line that says what no longer stands. |
| `docs/creative-direction.md` | What the site looks like and why: the idea, the letters, the colors, what moves, and what counts as a photograph. |
| `docs/roadmap.md` | What was put off on purpose, for later. |
| `CHANGELOG.md` | What changed in each release, and how to go back. |
| `CITATION.cff` | How to cite the archive, for GitHub and reference managers. |
| `LICENSE` | The MIT license, for the code only. See Rights. |
| `CNAME` | Serves the site at rpmarchive.net (GitHub Pages). |
| `.nojekyll` | Tells GitHub Pages to serve the files exactly as they are. |

## Rights

© 2026 Tamir Segal. All rights are reserved in the texts, the data, the drawings and the archive's own photographs; please ask before reusing them. The MIT license covers the code alone: `scripts/`, `site.js`, `site.css`, `home.js`, `home.css`, `cloth/scene.js` and the script and styles in `research/index.html`. The fonts keep their own license, and so does `count.js`, which is GoatCounter’s (ISC). Nike's names and codes are used only to identify the bags, and photographs on other sites belong to whoever took them. The photographs of RPM-UNIT-005 (BA5403-020) belong to Skorm_55 and those of RPM-UNIT-007 (DR5074-410) to KonzuWerkz, and are shown with permission. The same stands on [the site](https://rpmarchive.net/about/#rights); the line at the foot of every page is set once, in `scripts/build.py`.

An independent collector's archive, not affiliated with Nike, Inc.
