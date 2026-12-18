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

The column sets are the canonical schemas from the project's intake system. These repository files are the canonical corpus; the header-only copies in the Drive folder `01-corpus` are retired (a note there points here). Photographs stay in Drive. Leave a field empty when it was not read; write `[confirm]` for a field still to be read and `[infer]` for one taken from context. Both markers are meant to stay in place and show on the site as small flags.

The three dates never share a column: `production_date` (from the label, on the unit), `release_date` (from a dated source, on the code), `first_documented` (earliest dated mention).

## The site

`index.html` reads the corpus CSVs directly and joins them in the browser. There is no build step and nothing to keep running.

Every record has one address, the same in both reading modes:

- `#/unit/RPM-UNIT-001`: a physical bag, the archive's basic unit. The address is stable, but the record behind it changes as the CSVs change.
- `#/code/BA2037`: all units, reported colourways, register entries and legacy rows under one base code.
- `#/code/BA5403-333`: one reported colourway, with the sources that name it and the claims about it.
- `#/claim/RPM-CLAIM-001`, `#/gap/RPM-GAP-001`, `#/source/RPM-SOURCE-001`
- `#/legacy/BA2037-089`: a pre-corpus entry.
- Old `#/record/<sku>` links redirect to the unit, the code page, or the legacy entry.

**General** mode shows the bags, and only those a live claim stands behind. The catalog is a wall they hang on, and can be hung by date, style code or cloth. A sewn label marks a bag witnessed here, a swing tag a colourway known from its sources, a stitched outline one with no photograph to draw from. Hung by date, the wall leaves the years without a dated bag bare. A bag's place is the earliest date the corpus can cite for it, and the card says which kind of date that is. **Scholarly** mode shows the full witness record, every unit, the claims, gaps and sources, the `[confirm]` flags, and a chart of every dated record by base code.

Label photographs go in `photos/labels/`, hangtags in `photos/hangtags/`, with the file named after the unit (`RPM-UNIT-001.jpg`). A whole-bag photo goes in `photos/construction/<unit_id>-bag.jpg` and shows on the unit page in both modes. General mode also uses two cut-outs made from that photo, `<unit_id>-cutout.webp` and a brighter `<unit_id>-cutout-lit.webp`, both 873 × 1500. They are pictures for the page; the photo itself is the evidence. Without them the wall shows the photo and the unit page leaves out the lamp. Where the lamp goes for each part is in `LAMP` in `index.html`, in percent of the cut-out. The label, cropped and turned upright, goes in `photos/web/<unit_id>-label.jpg`: the unit page in General mode sets it beside what each line is read as, with the printed forms quoted in `label_form_notes`. The unit's `label_photo` field holds the file name. A code counts as `attested` only when a witness unit's label photograph is published here, so anyone can trace a claim to the unit, the photograph and the transcription without access to private storage. Full-resolution originals stay in Drive.

### Citing

Each record page gives a citation with its address, the corpus version (the last commit that changed `corpus/`, linked to that commit's frozen copy of the files) and the access date. The version is what pins the exact text cited. The catalog, the essay and the archive as a whole have one too. Each can be copied as text or as BibTeX. A tagged release with a Zenodo DOI will follow once the first units are logged.

A reported colourway cites its source fact by fact. `S009` is short for `RPM-SOURCE-009` and links to it; the full references stand at the foot of the list or page. A source page also cites the document itself, apart from the archive's record of it, and the Sources page downloads all of them as one `.bib` file. References are built from `corpus/rpm-sources.csv`, so a correction there corrects the citation. The corpus records no page titles: a reference describes the page (who published it, what it is, the codes it names) and puts that description in square brackets in BibTeX.

`CITATION.cff` gives GitHub its "Cite this repository" entry.

## Logging a unit

1. Photograph the interior label (and hangtag, if present). Put the label crop in `photos/labels/<unit_id>.jpg`.
2. Add one row to `corpus/rpm-units.csv`: label fields first, in the fixed reading order, then construction. Declare custody.
3. If this is the first photographed unit of its code, add or update the code's row in `corpus/rpm-codes.csv`.
4. If the code was in `legacy/catalog.csv`, delete that row.
5. Add a session row.

## Adding a reported colourway

A bag known from a page, not from a logged unit, enters through its source. No file lists colourways; the site reads them out of `corpus/rpm-sources.csv`. The RPM that Nike sells as Nike Sportswear (BA5971, FD7544) stays out, even where a shop calls it SB.

1. Add one source row per page, with the full code in `style_codes_named` (`BA5403-333`). A code marked `[confirm]` is not shown as a colourway until the reading is settled.
2. For a shop or resale page, put the colourway in brackets after the model name in `model_names_named`: `Nike SB RPM (noble green/noble green/midnight navy)`. If it shows the bag, end `notes` with `front: <image address> back: <image address>`, or with the front alone if that is all it has. The site links to those photographs and does not copy them: they belong to the seller.
3. For a Nike page (`manufacturer_page`), list each colourway in `attests` as `333 Noble Green/Noble Green/Midnight Navy (2021-10-14)`: suffix, colourway and, if the page gives it, the start of online sale. Photographs the page names go at the end of `notes`, with the suffix before each pair: `216 front: <image address> back: <image address>; 223 front: ...`. Where a shop page also has both sides, the site links to the shop's. A date that looks like a placeholder takes a flag, `(2019-01-01 [confirm])`: it then shows with the flag and never as a card's date. If only the archived address of a Nike page could be read, not the page, write `Address only` in `notes`, give the `archived_url`, and leave the colourway `[confirm]` in `attests`: the address establishes the code and the capture date, nothing more.
4. For a page that shows the colourway but prints no style code, mark the code `[infer]` (`BA5403-013 [infer]`) and say in `earliest_known_for` how it was matched: `BA5403-013 (by barcode, not by code)` or `(by photograph, not by code)`. Such a page can date the colourway but cannot establish the code, so another source must print it. For a barcode, write `Barcode 194501138154` in the notes of both; the check script compares them.
5. Add the base code to `corpus/rpm-codes.csv` as `reported`, and a claim that cites the source. General mode shows a colourway only when a live claim stands behind it.
6. Its bag is drawn, not photographed, on a general outline: one for every backpack, one for a duffle, one for a waistpack. Colours read off the linked photographs go in `CLOTH` in `index.html`: `ground` is the cloth, `straps` the webbing from the top down, `thread` its stitching, `foot` the base, `handle` and `bind` the handle and edging where they differ, `label` the colour on the maker's patch (drawn as a plain bar, never the logo). A print is a tile in `cloth/` (`print: true`, or the code whose tile it shares), with `plain` for the cloth round a printed front panel; a figure woven into every strap is `figure: true`, and a tape laid along some of them `tape: true`. `kind` is what the bag hangs under by cloth. Without an entry it shows as a stitched outline. The drawings illustrate; they are not evidence.

A barcode database (`barcode_database`) is entered like a shop page, dated by the earliest shop price it keeps. A hangtag read from a seller's photograph goes in the `attests` and `notes` of its source; it is not counted under `production_dates_observed`, which belongs to logged units.

When a unit with that code is logged, the colourway leaves the reported list. Its page stays at the same address and links to the unit.

## Checking changes

```bash
python3 scripts/check_corpus.py   # schemas, ids, references, public-witness rule, construction fields
python3 -m http.server            # then open http://localhost:8000
```

The page loads the CSVs, so open it through a server; double-clicking `index.html` won't load them. The check is optional: the site does not depend on it.

## Other files

| Path | What it is |
|---|---|
| `cloth/` | Drawn prints for the reported colourways. Illustrations, not photographs. |
| `photos/share.jpg` | The picture shown when a link to the site is shared. |
| `docs/Methodology.md` | Research notes behind the Year Zero (BA2037) essay. |
| `CITATION.cff` | How to cite the archive, for GitHub and reference managers. |
| `CNAME` | Serves the site at rpmarchive.net (GitHub Pages). |

An independent collector's archive, not affiliated with Nike, Inc.
