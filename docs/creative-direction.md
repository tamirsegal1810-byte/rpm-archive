# Creative direction

Written on 25 December 2026, for the second front page and for the other pages, which took its look the same day. The front page was finished on the 26th: one light, real cloth, and a rack of whole bags. It says what the site is made of and why, so that whoever changes it next can keep it in one hand. How to change it is in the README.

## The idea

**The page is the front of the bag.** Lengths of webbing run across it, one under the other, and whatever there is to see hangs between them. What a section says loudest is woven into its strap. A section where nothing hangs from the strap or goes under it has none, and a plain heading instead (since 26 December 2026). That is not a graphic idea laid over the subject; it is how one of the bags does it: FN4765-010 has the word JAPAN woven into a row of its webbing.

**The front page opens like the bag.** A black BA2037-089 and a tan BA2037-330 are joined along the seam down their middle, with one strap across both. Handle, rim and every row of webbing run on from one to the other. Scroll, and the two halves part along the seam. Behind them hangs everything found so far. That is the one thing a visitor should remember tomorrow, so nothing else on the page competes with it.

Everything after it is quieter: photographs, as large as they allow, and few words.

## The letters

- **RPM Webbing** says what is loudest, on straps and nowhere else. It is made here (`scripts/weave_letters.py`, 4 KB) from Archivo at its narrowest: every capital is laid out again in 22 rows of thread, every second row half a step to the side, because a loom has no curves. The threads run on through the strap, and the stitches that sew the strap down go through the letters, as they do on the bag. It is a font, so a heading is still text.
- **Archivo**, at its narrowest and heaviest, is for names and headings that are not on a strap; at its normal width it is for everything to be read.
- **Chivo Mono** is for what is printed on a label or in a catalog entry, and for nothing else. A style code is given as the label prints it, on two lines: `BA2037 330` over `042007 ESM`.
- **Source Serif** is the essay's.

Only the cover has letters as large as the cover’s. The straps of the sections after it are lower, and those that carry two names are lower still.

On the front page the straps are cloth as well: `cloth/webbing.webp` is one repeat of webbing in the rows of the letters, and lies over strap and letters alike. They are a little rounded, pulled in where the stitches go through, and throw a shade on whatever hangs from them.

## The light

One lamp for the whole front page, above it on the left. Every bag on it throws its shade to the right and down, whether it is a photograph or a drawing, and the wall is a little brighter where the lamp falls. Nothing else gives light: no glow, no gloss, no reflection.

## The colors

| | | Taken from |
|---|---|---|
| Nylon | `#1b1b1a` | BA2037-089 |
| Wall | `#e9e6e0` | the wall it was photographed against |
| Cement | `#d3d2cc` | the elephant print of BA2449-089 |
| Loden | `#57533d` | BA2037-330 in the shade |
| Paper | `#f4f1e8` | the label sewn inside |

Each strap on the front page has the color of a bag: the light blue of BA4592-462's two board straps, the tan and the olive of BA2037-330, black. On the cover the black half hangs on the wall and the tan half on loden, its own shade, and nothing of the two rooms is left. The red behind FN4765-010 is that of the flag sewn to it, darkened until white words stand on it. There is no accent color beside these.

## The front page, from the top

1. **Before it was RPM.** Two photographs, one bag, three sentences. In 2007 a dealer catalog of Nike SB calls it the SB Backpack; the oldest catalog found that says RPM is for summer 2014.
2. **Seventy-five colors so far.** All of them side by side on a few rails, sorted by color, each one whole, in every window. Point at one, run along a rail with a finger or the arrow keys, and it comes out of the row with its name, code and date. At the end hang the ones nobody has photographed, as the paper they would be cut from: the lines of their model, which is known, their code, and no color, because that is what is missing.
3. **Built to carry a board.** BA4592-462, and a board drawn to its scale under both straps. It slides in as the page is scrolled.
4. **Four fronts since 2007.** Four bags, each over its year cut from its own cloth, and the upper strap of each close up, to one scale.
5. **Black on black.** BA2037-089 with six close-ups and a line to where each sits. Then the back of BA5403-020, and eight marks in the order of their dates.
6. **Look inside.** Three linings and the labels sewn to them.
7. **SB Backpack, 2007 / RPM, 2014.** Two pages of Nike's catalogs, set again from their own words.
8. **Who was this one made for?** FN4765-010, hanging from the strap by its own handle; its band, its flag and the badge with the Eiffel Tower, and what is not known about it.
9. **"I wanted an RPM and found no catalog of them."** The collector: his hand, the label of April 2007, his own sentence from the essay, and then who he is, in the first person. About begins with the same photograph and says a little more. Only what he has said himself stands there.
10. The way to everything else, and how to get in touch.

A phone has its own version: the straps lie one under the other, five rails instead of three, the photographs from edge to edge, one thing at a time.

## What moves

Three things on the front page, each because it shows something: the bag opens, a bag comes out of the rack, the board goes under its straps.

**The bag opens by its place on the page, never by a clock.** Half a screen of scrolling opens it, and every stop on the way is a picture one could keep: the words fade where they stand, the strap goes slack and then lets go in one piece, the bag is alone, its halves part along the seam, and the moment they are out the wall has its whole name, right under the navigation. That is the one end of it: Open and every link to the wall lead there, and there it rests for one notch of a wheel before the page moves on. Nothing but the halves moves sideways, no word is ever cut, and the wall cannot be touched before it is free. A bag comes out for a pointer that moves, not for one that rests. Open scrolls the page as a hand would, and whoever scrolls can stop it, but nothing else does. The four spans are named at the top of that part of `home.js`, the length of the way is `--way` in `home.css`, and `.here` stands at its end.

For whoever asks their system for less movement, and without scripts, everything stands where it belongs and the rack comes after the bag.

## What is a photograph, and what is not

- **Photographs** are cropped and made smaller, never painted or generated. Here on the front page they are also put into one light, because they were taken under a yellow lamp, beside a red door and on a sofa: black nylon is black, a white label is white, two straps of one color have one color. `scripts/light.py` does it with a few numbers for a whole photograph, and changes nothing that has an edge: creases, lint and wear stay. Where the lamp and the dye cannot be told apart, the color is left alone. On every other page the photographs keep their colors; only the cut-out on a bag's wall has its light set.
- **The cover** is the one place where they are bent. Its two bags were photographed in two rooms, one from above and one hanging, so their rows lay at different heights. `scripts/cover.py` sets both upright and stretches each a little up or down until handle, rim and rows meet halfway, and leaves the rooms out. No part of one bag is put on the other. The text on the cover says that there are two, About says that they were stretched, and each bag's own page shows the photographs with their colors left alone.
- **Cut-outs** are the ones the archive already had. They are not the photographs untouched: the room is cut away and the light set for the wall. Measured against the photographs they were cut from on 26 December 2026, three of the six are darker (RPM-UNIT-002, -004 and -005, by 11 to 16 of 100 in lightness), one is lighter and has the red of a closet door taken out (RPM-UNIT-006), and one is as its photograph but for a loose strap that is left out (RPM-UNIT-001). The sixth, RPM-UNIT-003, is cut from a photograph that is not kept here, so there is nothing to measure it against; its page says that it comes from another photograph. About and each bag's page say what was done. Under the cut-out, each bag's page shows the photographs with their colors left alone.
- **The photographs online** are copies made for the site: smaller, some cropped, without the camera's data. In those of RPM-UNIT-005 and -006 the room behind the bag is cut away as well. The camera's own files are not in the repository, so that the copies keep the camera's colors is the archive's own account and was not measured.
- **Drawings** hang only in the rack and on the 2014 catalog page, and are called drawings there. They have folds and shadows now, so the word matters more: it is on the label of every one that comes out of the row.
- **Paper** hangs where no photograph has turned up. On the other pages it is an outline.
- **Nike's catalogs** are given in words. The pictures in them are Nike's. On the page of 2007 the two bags are photographs of the archive's own. No frame stands empty: an empty one looks like a picture that failed to load.
- **Other people's photographs** carry their names.

## How it speaks

Short sentences that a skater would say, and nothing the record does not bear out. Weighed and left out: "the original", because the record only knows the oldest one *found*; "same bag" over the four fronts, because seven rows of webbing became five; "every RPM", because nobody can know that. A year under a front is the year it first turns up, and the page says so. No full stops after headings, but for the first: the others would sound like advertising.

The site is one collector's. It does not look like Nike's, does not suggest that Nike has anything to do with it, and does not ask Nike for anything. Where the record has a question, the page asks it, and says how to answer.
