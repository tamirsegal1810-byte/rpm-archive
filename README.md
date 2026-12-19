# Nike SB RPM Archive

A documentary corpus of the Nike SB bags line (the RPM backpack and the models released alongside it), built from primary evidence: interior labels, construction, and dated sources.

**Site:** [rpmarchive.net](https://rpmarchive.net)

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

The column sets are the canonical schemas from the project's intake system. These repository files are the canonical corpus; the header-only copies in the Drive folder `01-corpus` are retired (a note there points here). Photographs stay in Drive. Leave a field empty when it was not read; write `[confirm]` for a field still to be read and `[infer]` for one taken from context. Both markers are meant to stay in place; the site does not show them.

The three dates never share a column: `production_date` (from the label, on the unit), `release_date` (from a dated source, on the code), `first_documented` (earliest dated mention).

## The site

`index.html` is a catalog of the bags. It reads `corpus/rpm-sources.csv` and `corpus/rpm-units.csv` in the browser and needs no build step. It says things in plain words and leaves out everything else the corpus holds: ids, statuses, claims, gaps, and the `[confirm]` and `[infer]` markers, which stay in the files. The version with the full scholarly layer (General and Scholarly modes, claims, gaps, sources, citations) is commit `67e7b02` of 18 December 2026. To bring it back: `git checkout 67e7b02 -- index.html`.

| Address | Page |
|---|---|
| `#/` | One bag at a time on its wall, what an RPM is, all the bags, the colors with no photo, the essay |
| `#/bags`, `#/rpm`, `#/missing` | The same page, at that part |
| `#/code/BA5403-333` | One bag. `#/unit/RPM-UNIT-001` opens the bag that unit is |
| `#/code/BA5403` | The bags of one base code |
| `#/essays/essay-01` | The essay |

Older addresses (`#/claim/...`, `#/source/...`, `#/catalog`) open the bags.

What the page works out for itself:

- **A bag** is any full style code in `style_codes_named` without a marker, or a logged unit. With an entry in `CLOTH` (in `index.html`) it hangs on the wall; without one it is listed under "No photo yet".
- **Its name** is Nike's own wording first, then a shop's.
- **Its date** is the first of these it has: "Made" (a unit's label, or a hangtag quoted in `attests` as `made 02/2014, factory ESM`), "On sale" (the date in a Nike page's `attests`), "First spotted" (the earliest dated page). A date marked `[infer]` is given as "around"; one marked `[confirm]` is not used; nor is the date of a resale listing, which says nothing about when the bag was new.
- **The photos** are links to the shop's own. Only photographs of logged units are shown.

The bags are drawn, not photographed, all but logged units: `cloth/scene.js` draws the painted wall, the number cut from the bag's cloth and the bag itself as one lit scene, and in the same light the strips of cloth on the group cards and along the foot of the stage. A bag with no photo is drawn in dashed outline. Where the browser cannot light the scene, and on paper, the page draws a flat version. `cloth/` also holds the prints, the webbing (`rail.webp` with the header's loops, `strap.webp` plain) and the nylon behind whatever is not a painted wall (`nylon.webp`). When `cloth/scene.js` changes, raise the number after it in `index.html` (`cloth/scene.js?2`), so that no browser pairs an old copy with a new page.

The sizes of type, the height of anything to press and the space round a section are each set once, at the top of the styles in `index.html`.

Label photographs go in `photos/labels/`, hangtags in `photos/hangtags/`, with the file named after the unit (`RPM-UNIT-001.jpg`), and whole-bag photographs in `photos/construction/`. For a logged unit the page also uses two cut-outs, `photos/construction/<unit_id>-cutout.webp` and a brighter `-cutout-lit.webp` (873 × 1500, named in the bag's `CLOTH` entry as `photo`), and two smaller copies in `photos/web/`: `<unit_id>-label.jpg`, the label cropped and turned upright, and `<unit_id>-bag.jpg`. A code counts as `attested` only when a witness unit's label photograph is published here. Full-resolution originals stay in Drive.

`CITATION.cff` gives GitHub its "Cite this repository" entry.

## Logging a unit

1. Photograph the interior label (and hangtag, if present). Put the label crop in `photos/labels/<unit_id>.jpg`.
2. Add one row to `corpus/rpm-units.csv`: label fields first, in the fixed reading order, then construction. Declare custody.
3. If this is the first photographed unit of its code, add or update the code's row in `corpus/rpm-codes.csv`.
4. If the code was in `legacy/catalog.csv`, delete that row.
5. Add a session row.

## Adding a reported colourway

A bag known from a page, not from a logged unit, enters through its source. No file lists colourways; the site reads them out of `corpus/rpm-sources.csv`. The RPM that Nike sells as Nike Sportswear (BA5971, FD7544) stays out, even where a shop calls it SB.

1. Add one source row per page, with the full code in `style_codes_named` (`BA5403-333`). A code marked `[confirm]` does not appear on the site until the reading is settled.
2. For a shop or resale page, put the colourway in brackets after the model name in `model_names_named`: `Nike SB RPM (noble green/noble green/midnight navy)`. If it shows the bag, end `notes` with `front: <image address> back: <image address>`, or with the front alone if that is all it has. The site links to those photographs and does not copy them: they belong to the seller.
3. For a Nike page (`manufacturer_page`), list each colourway in `attests` as `333 Noble Green/Noble Green/Midnight Navy (2021-10-14)`: suffix, colourway and, if the page gives it, the start of online sale. Photographs the page names go at the end of `notes`, with the suffix before each pair: `216 front: <image address> back: <image address>; 223 front: ...`. Where a shop page also has both sides, the site links to the shop's. A date that looks like a placeholder takes a flag, `(2019-01-01 [confirm])`, and the site then passes over it. If only the archived address of a Nike page could be read, not the page, write `Address only` in `notes`, give the `archived_url`, and leave the colourway `[confirm]` in `attests`: the address establishes the code and the capture date, nothing more.
4. For a page that shows the colourway but prints no style code, mark the code `[infer]` (`BA5403-013 [infer]`) and say in `earliest_known_for` how it was matched: `BA5403-013 (by barcode, not by code)` or `(by photograph, not by code)`. Such a page can date the colourway but cannot establish the code, so another source must print it. For a barcode, write `Barcode 194501138154` in the notes of both; the check script compares them.
5. Add the base code to `corpus/rpm-codes.csv` as `reported`, and a claim that cites the source.
6. Its bag is drawn on a general outline: one for every backpack, one for a duffle (`shape: 'duffle'`), one for a waist pack (`shape: 'waist'`). Colors read off the linked photographs go in `CLOTH` in `index.html`: `ground` is the cloth, `straps` the webbing from the top down, `thread` its stitching, `foot` the base, `handle` and `bind` the handle and edging where they differ, `label` the color on the maker's patch (drawn as a plain bar, never the logo). A print is a tile in `cloth/` (`print: true`, or the code whose tile it shares), with `plain` for the cloth round a printed front panel; a figure woven into every strap is `figure: true`, and a tape laid along some of them `tape: true`. `kind` is the group it hangs in, `paint` the color of its wall and `note` a line on what you see. Without an entry the bag is listed under "No photo yet".

A barcode database (`barcode_database`) is entered like a shop page, dated by the earliest shop price it keeps. A hangtag read from a seller's photograph goes in the `attests` and `notes` of its source; it is not counted under `production_dates_observed`, which belongs to logged units.

When a unit with that code is logged, its page stays at the same address and takes the unit's label, date and photographs.

## Checking changes

```bash
python3 scripts/check_corpus.py   # schemas, ids, references, public-witness rule, construction fields
python3 -m http.server            # then open http://localhost:8000
```

The page loads the CSVs, so open it through a server; double-clicking `index.html` won't load them. The check is optional: the site does not depend on it.

## Other files

| Path | What it is |
|---|---|
| `cloth/` | The scene the page draws, the prints on the drawn bags, the webbing and the nylon. Illustrations, not photographs. |
| `photos/share.jpg` | The picture shown when a link to the site is shared. |
| `docs/Methodology.md` | Research notes behind the Year Zero (BA2037) essay. |
| `CITATION.cff` | How to cite the archive, for GitHub and reference managers. |
| `CNAME` | Serves the site at rpmarchive.net (GitHub Pages). |

An independent collector's archive, not affiliated with Nike, Inc.
