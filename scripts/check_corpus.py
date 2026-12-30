#!/usr/bin/env python3
"""Integrity check for the RPM archive corpus.

Run from the repository root:  python3 scripts/check_corpus.py

The site does not depend on this script; it reads the CSVs directly. The check
exists to catch the failures the archive's rules forbid before they reach the
site: a code without a witness, a claim citing a unit that does not exist, an
in-hand unit without construction fields, a gap closed by nothing.

Exit status 0 when there are no errors (warnings are allowed), 1 otherwise.
Standard library only.
"""
import csv
import os
import re
import sys

SCHEMA = {
    "corpus/rpm-units.csv": ["unit_id", "model_name", "style_code", "color_suffix", "colorway_name", "production_date", "factory_code", "label_photo", "label_form_notes", "hangtag", "hangtag_photo", "qr_sticker", "custody", "source_ref", "first_documented", "observed_date", "body_material", "print_motif", "modular_attachment", "molle", "padding", "hardware", "region_labels", "condition", "notes"],
    "corpus/rpm-codes.csv": ["style_code", "model_name", "status", "release_date", "release_source_id", "first_documented", "first_documented_source_id", "color_suffixes_observed", "production_dates_observed", "factories_observed", "unit_count", "witness_unit_ids", "period_assignment", "notes"],
    "corpus/rpm-sources.csv": ["source_id", "source_type", "publisher", "url", "archived_url", "publication_date", "accessed_date", "attests", "style_codes_named", "model_names_named", "earliest_known_for", "notes"],
    "corpus/rpm-gaps.csv": ["gap_id", "gap_type", "span", "description", "what_would_close_it", "searched_where", "last_searched", "status", "closed_by"],
    "corpus/rpm-claims.csv": ["claim_id", "statement", "claim_type", "evidence_unit_ids", "evidence_source_ids", "construction_criterion", "status", "confidence", "raised_date", "superseded_by", "notes"],
    "corpus/rpm-sessions.csv": ["session_date", "units_added", "units_edited", "codes_touched", "gaps_opened", "gaps_closed", "claims_changed", "minutes", "next_action", "notes"],
    "legacy/catalog.csv": ["sku", "name", "era", "status", "colorway", "notes", "corpus_note"],
}
CUSTODY = {"in_hand", "incoming", "watching", "observed_listing", "observed_thirdparty", "cancelled"}
CONSTRUCTION = ["body_material", "print_motif", "modular_attachment", "molle", "padding", "hardware"]
CODE_STATUS = {"attested", "reported"}
CLAIM_STATUS = {"speculative", "open", "supported", "superseded", "retracted"}
GAP_STATUS = {"open", "closed"}
MARK = re.compile(r"\[(confirm|infer)\]")

errors, warnings = [], []


def err(where, msg):
    errors.append(f"ERROR  {where}: {msg}")


def warn(where, msg):
    warnings.append(f"warn   {where}: {msg}")


def clean(value):
    return MARK.sub("", value or "").strip()


def ids(value):
    return [x for x in re.split(r"[;,\s]+", clean(value)) if x]


def load(path):
    if not os.path.exists(path):
        err(path, "file missing")
        return []
    with open(path, encoding="utf-8", newline="") as fh:
        reader = csv.DictReader(fh)
        header = [h.strip() for h in (reader.fieldnames or [])]
        if header != SCHEMA[path]:
            err(path, f"header does not match the schema.\n         expected: {','.join(SCHEMA[path])}\n         found:    {','.join(header)}")
        rows = []
        for n, row in enumerate(reader, start=2):
            if None in row:
                err(f"{path} line {n}", "more cells than columns (unquoted comma?)")
            rows.append({k.strip(): (v or "").strip() for k, v in row.items() if k is not None})
            rows[-1]["_line"] = n
        return rows


def check_ids(path, rows, key, pattern):
    seen = set()
    for r in rows:
        where = f"{path} line {r['_line']}"
        value = r.get(key, "")
        if not re.fullmatch(pattern, value):
            err(where, f"{key} '{value}' does not match {pattern}")
        if value in seen:
            err(where, f"duplicate {key} '{value}'")
        seen.add(value)
    return seen


def main():
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    units = load("corpus/rpm-units.csv")
    codes = load("corpus/rpm-codes.csv")
    sources = load("corpus/rpm-sources.csv")
    gaps = load("corpus/rpm-gaps.csv")
    claims = load("corpus/rpm-claims.csv")
    load("corpus/rpm-sessions.csv")
    legacy = load("legacy/catalog.csv")

    unit_ids = check_ids("rpm-units", units, "unit_id", r"RPM-UNIT-\d{3}")
    source_ids = check_ids("rpm-sources", sources, "source_id", r"RPM-SOURCE-\d{3}")
    claim_ids = check_ids("rpm-claims", claims, "claim_id", r"RPM-CLAIM-\d{3}")
    check_ids("rpm-gaps", gaps, "gap_id", r"RPM-GAP-\d{3}")
    by_unit = {u["unit_id"]: u for u in units}

    def photo_path(unit):
        photo = clean(unit.get("label_photo", ""))
        if not photo:
            return ""
        return photo if "/" in photo else os.path.join("photos", "labels", photo)

    def photo_public(unit):
        # The witness is auditable only if its label photograph is published with the corpus.
        path = photo_path(unit)
        return bool(path) and os.path.exists(path)

    for u in units:
        where = f"rpm-units {u['unit_id']}"
        custody = u["custody"]
        if custody not in CUSTODY:
            err(where, f"custody '{custody}' must be declared as one of {sorted(CUSTODY)}")
        date = u["production_date"]
        if date and not re.fullmatch(r"(\d{2}/\d{4})?\s*(\[(confirm|infer)\])?", date):
            err(where, f"production_date '{date}' is not MM/YYYY")
        if custody == "in_hand":
            missing = [f for f in CONSTRUCTION if not u[f]]
            if missing:
                err(where, f"in_hand unit is missing construction fields: {', '.join(missing)} (use [confirm] if not yet read)")
        if not photo_path(u):
            err(where, "no label photograph recorded (photograph before transcription, or the unit is not logged)")
        elif not photo_public(u):
            warn(where, f"label photograph '{clean(u['label_photo'])}' is not in the repository; the unit cannot witness an attested code until it is")
        ref = clean(u["source_ref"])
        if ref.startswith("RPM-SOURCE-") and ref not in source_ids:
            err(where, f"source_ref '{ref}' does not exist")

    # The site reads reported colourways out of these fields (README, "Adding a reported colourway").
    def codes_in(source, flag=""):
        return [m[1] for m in (re.fullmatch(r"([A-Z]{2}\d{4}-\d{3})" + re.escape(flag), x.strip()) for x in source["style_codes_named"].split(";")) if m]

    def barcodes(source):
        return {x.lstrip("0") for x in re.findall(r"\b[Bb]arcode (\d{11,14})\b", source["notes"])}

    def colour(source):                                    # the first colour of the colourway in brackets
        m = re.search(r"\(([^()/]+)[^()]*\)$", clean(source["model_names_named"]))
        return m[1].strip().lower() if m else ""

    for s in sources:
        where = f"rpm-sources {s['source_id']}"
        named = codes_in(s)
        # A code marked [infer] was matched to the page, not printed on it. Another source must print
        # it, and a match by barcode must be one that can be checked.
        for code in codes_in(s, " [infer]"):
            how = re.search(r"\(by (photograph|barcode|name), not by code\)", s["earliest_known_for"])
            printed = [o for o in sources if code in codes_in(o)]
            if not how:
                err(where, f"{code} is marked [infer], but earliest_known_for does not say '(by photograph, not by code)', '(by barcode, not by code)' or '(by name, not by code)'")
            if not printed:
                err(where, f"{code} is marked [infer], but no source prints that code")
            elif how and how[1] == "barcode" and not any(barcodes(s) & barcodes(o) for o in printed):
                err(where, f"matched to {code} by barcode, but no source that prints {code} gives the same 'Barcode <number>' in its notes")
            elif how and how[1] == "name" and not any(colour(s) and colour(s) == colour(o) for o in printed):
                err(where, f"matched to {code} by name, but no source that prints {code} has a colourway in brackets that begins with the same colour")
        # Photograph links end the notes. A shop page shows one colourway; a Nike page can show several, so
        # each of its pairs starts with the suffix. So does an article that shows several.
        pair = r"front: https?://[^\s;]+(?: back: https?://[^\s;]+)?"
        if (s["source_type"].startswith("manufacturer") or (s["source_type"] == "web_article" and len(named) > 1)) and re.search(r"\b(front|back): ", s["notes"]):
            tail = re.search(rf"(?:^|\s)(\d{{3}} {pair}(?:; \d{{3}} {pair})*)$", s["notes"])
            if not tail:
                err(where, "photograph links on a Nike page must end the notes as '216 front: <address> back: <address>; 223 front: ...'")
            shown = re.findall(r"(\d{3}) front: ", tail[1]) if tail else []
            for suffix in shown:
                if shown.count(suffix) > 1 or not any(code.endswith("-" + suffix) for code in named):
                    err(where, f"links photographs of -{suffix}, which must be one of the codes named, and only once")
        elif re.search(r"\b(front|back): ", s["notes"]):
            if not re.search(rf"\b{pair}$", s["notes"]):
                err(where, "photograph links must end the notes as 'front: <address> back: <address>', or 'front: <address>' alone")
            if len(named) + len(codes_in(s, " [infer]")) != 1:
                err(where, f"links photographs but names {len(named) + len(codes_in(s, ' [infer]'))} full style codes; it must name one")
            if not re.search(r"\([^()]+\)$", clean(s["model_names_named"])):
                err(where, "links photographs but gives no colourway in brackets after the model name")
        # A Nike page known by its archived address only: the address names the code, the rest is still to be read.
        if "Address only" in s["notes"]:
            if not s["archived_url"]:
                err(where, "read by address only, but archived_url is empty")
            if "[confirm]" not in s["attests"]:
                err(where, "read by address only, so attests must mark the colourway [confirm]")
            for code in named:
                if code not in s["url"]:
                    err(where, f"read by address only, but the address does not contain {code}")
        elif s["source_type"].startswith("manufacturer"):
            for code in named:
                if not re.search(rf"\b{code[-3:]} [^;().]+( \(\d{{4}}-\d\d-\d\d( \[confirm\])?\))?[;.]", s["attests"]):
                    err(where, f"attests gives no colourway for {code} (expected '{code[-3:]} Colour/Colour/Colour')")

    for c in codes:
        where = f"rpm-codes {c['style_code'] or 'line ' + str(c['_line'])}"
        status = clean(c["status"])
        witnesses = ids(c["witness_unit_ids"])
        for w in witnesses:
            if w not in by_unit:
                err(where, f"witness '{w}' is not a logged unit")
        for key in ("release_source_id", "first_documented_source_id"):
            s = clean(c[key])
            if s and s not in source_ids:
                err(where, f"{key} '{s}' does not exist")
        if status not in CODE_STATUS:
            err(where, f"status '{c['status']}' must be one of {sorted(CODE_STATUS)}")
        elif status == "attested" and not any(w in by_unit and photo_public(by_unit[w]) for w in witnesses):
            err(where, "attested, but no witness unit has its label photograph in the repository (no code without a public witness)")
        elif status == "reported" and not (clean(c["release_source_id"]) or clean(c["first_documented_source_id"])):
            err(where, "reported, but no source_id points at dated documentary evidence")

    for c in claims:
        where = f"rpm-claims {c['claim_id']}"
        status = clean(c["status"])
        if status not in CLAIM_STATUS:
            err(where, f"status '{c['status']}' must be one of {sorted(CLAIM_STATUS)}")
        cited = ids(c["evidence_unit_ids"])
        for x in cited:
            if x not in unit_ids:
                err(where, f"cites unit '{x}', which is not logged")
        for x in ids(c["evidence_source_ids"]):
            if x not in source_ids:
                err(where, f"cites source '{x}', which does not exist")
        if not cited and status in {"open", "supported"}:
            err(where, f"status '{status}' but cites no unit_ids; a claim that cannot cite units is speculative")
        sup = clean(c["superseded_by"])
        if sup and sup not in claim_ids:
            err(where, f"superseded_by '{sup}' does not exist")

    for g in gaps:
        where = f"rpm-gaps {g['gap_id']}"
        status = clean(g["status"])
        if status not in GAP_STATUS:
            err(where, f"status '{g['status']}' must be open or closed")
        closer = clean(g["closed_by"])
        if status == "closed" and closer not in unit_ids | source_ids:
            err(where, "closed, but closed_by does not name a logged unit or source")

    unit_codes = set()
    for u in units:
        s, x = clean(u["style_code"]), clean(u["color_suffix"])
        unit_codes.add(f"{s}-{x}" if s and x and "-" not in s else s)
    seen = set()
    for r in legacy:
        where = f"legacy {r['sku'] or 'line ' + str(r['_line'])}"
        if not re.fullmatch(r"[A-Z]{2}\d{4}-\d{3}", r["sku"]):
            err(where, "sku is not in Nike format (BA5403-010)")
        if r["sku"] in seen:
            err(where, "duplicate sku")
        seen.add(r["sku"])
        if r["sku"] in unit_codes:
            warn(where, "a unit with this code is now logged; retire the register row")

    for line in errors + warnings:
        print(line)
    print(f"\n{len(units)} units, {len(codes)} codes, {len(sources)} sources, {len(claims)} claims, {len(gaps)} gaps, {len(legacy)} pre-corpus rows.")
    print(f"{len(errors)} errors, {len(warnings)} warnings.")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
