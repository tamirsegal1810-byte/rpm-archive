# Changelog

## 2026-12-30: thirteen more colors

- **88 colors, up from 75.** New: BA2449-330 (olive, elephant print), BA3280-223 (woodland camo), BA4592-069 (black and red), BA4592-321 (green), BA4592-621 (red on dark red), BA5130-220 (a warm dark grey), BA5130-325 (cargo khaki), BA5130-387 (palm green), BA5403-222 (medium olive), BA5403-230 (light beige), BA5403-355 (sequoia), BA5403-440 (light armory blue) and BA5403-652 (burgundy crush). All are drawn from photographs on other sites, which their pages link to.
- **Three labels, photographed by sellers.** BA2449-330: August 2007. BA4592-321: February 2013. BA5403-223, which was here already: October 2018. All three say ESM. A bag's page now says so ("by the label inside one bag, photographed by its seller") and links to the photograph. They are not logged as units, because the archive has neither the bags nor the pictures.
- **What the olive one changes.** The BA2449 was being made two months after the archive's black BA2037, not more than a year later. The history said that the black one of 2008 was the only dated bag of its model; that sentence is gone. New: RPM-CLAIM-038. The essay is as it was.
- BA2449 and BA3280 have a page of their own now, with two colors each.
- A page can be matched to a code by the name of its color (`by name, not by code`), and its photograph is linked if no page with the code has one. BA5130-325 and BA5403-222 are the first.
- In `cloth/look.js`, `pocket` gives the side pockets a webbing of their own.

What rests on little: BA4592-069 and -621 on one seller, BA5403-652 on one shop, BA5130-325 on the title of a page that is gone.

To go back: revert this commit and run `build.py`.

## 2026-12-29: who the Japan bag was made for

- The page of FN4765-010 says at the top that nobody has confirmed who it was made for, and so does its description for searches. The history said so already; the bag's own page did not. Google's summary for the code had given it as a fact that the bag was made for Japan's Paris 2024 kit.
- A bag can have such a line in `cloth/look.js` now: `open`.

RPM-CLAIM-028 stays open. To go back: revert this commit and run `build.py`.

## 2026-12-26: a counter only the keeper can see

- Every page counts its visits with GoatCounter: the page, the site somebody came from, the country, the kind of browser and the width of the screen. No cookies. The numbers are behind the keeper’s own login; nothing on the site shows them.
- The script is kept here as `count.js`, unchanged (ISC license). `COUNTER` in `scripts/build.py` holds the account’s code, and `""` takes the line off every page but `research/index.html`, which has it written in by hand.
- About says so in two sentences, under Rights.

To see the site without counting yourself, open `rpmarchive.net/#toggle-goatcounter` once in each browser you use.

To go back: revert this commit and run `build.py`.

## 2026-12-26: codes on the front page’s photographs, and an error at Google

- **Codes.** Sixteen photographs on the front page say in their description (alt text) which bag they show: BA2037-089, BA2037-330, BA2449-089, BA4592-462, BA5403-020, FN4765-010. Each code is that of the unit the picture was cut from. The green, the spotted and the desert camo still have none, because no label of theirs is in the record.
- **The error.** Search Console marked bag pages with an invalid product: the model that a bag belongs to was named there as a `ProductGroup`, and Google asks for an offer, a review or a rating with one. Nothing is for sale here, so the line has left the pages’ data. The path to the model stays in the breadcrumbs.

Nothing that can be seen on a page has changed.

To go back: revert this commit and run `build.py`.

## 2026-12-26: quieter headings

- On the front page a strap is now kept for the sections where something hangs from it or goes under it: the cover, the rack, the board, the four fronts, the Japan bag. "Black on black", "Look inside" and "SB Backpack, 2007 / RPM, 2014" have a plain heading.
- The photograph on About is cropped closer, and stays beside the words in a low window, so that the label is in sight at once.

To go back: revert this commit and run `build.py`. The site as it was before is also kept in the branch `before-quiet-headings`.

## 2026-12-26: where the Japan bag came from, and its sister

- **The Japan bag (FN4765-010, RPM-UNIT-003).** The pages said that no page shows or sells it. That was wrong: its owner bought it new on eBay on May 14, 2025, and the listing is still online with a photograph (RPM-SOURCE-164). The wear on it is from gentle use since, never with a board on it.
- **A sister bag.** FN4747-451, seen on eBay as well, says USA where this one says JAPAN, has the same badge, and wears a Nike SB patch (RPM-SOURCE-165). It has no entry of its own yet, so the count of colors is as it was.
- **SS.** The sister's hangtag reads SU24-SS, and the label of the Japan bag ends in SS. A guide to Nike's soccer shirts explains the letters as sales sample (RPM-SOURCE-166). The pages call that the probable meaning.
- RPM-CLAIM-027 and -028 have more to rest on and stay open. The seller called the bag Nike Sportswear, and the record says so.

To go back: revert this commit and run `build.py`.

## 2026-12-26: no favorite

- The first page and About no longer say which bag is the keeper’s favorite. On About, the sentence about the bag he keeps unworn stood beside it, and now closes the paragraph before.

To go back: revert this commit and run `build.py`.

## 2026-12-26: a last line about the keeper

- “Behind the archive”, on About, ends with a line of its own: “I looked for whoever was keeping track of this bag, and found no one. So that’s my job now.” It says what was looked for and not found, as the record does. It does not say that nobody at Nike keeps track.

To go back: revert this commit and run `build.py`.

## 2026-12-26: what the research files cover, and LinkedIn

Two small points, from a reading of the site from outside.

- **What the research files cover.** Their header and introduction spoke of the Nike SB bags line, "2007 to the present", with "the models released alongside it". The register holds the RPM, with the duffle and the waist pack sold under its name, and nothing else, and its latest date is May 2023. They say so now, as the rest of the site does.
- **LinkedIn.** Reddit and GitHub each need an account that many readers do not have. About names LinkedIn as well, for anything that is not a photograph of a bag. The two ways to send photographs are as they were.

Not changed: the title under which the archive is cited, in `CITATION.cff` and in the BibTeX of the research files, and the two descriptions in the head of `research/index.html`. They still say "Nike SB bags line".

To go back: revert this commit and run `build.py`.

## 2026-12-26: the record checked against its sources

An outside review of the site listed what did not agree with itself. Each point was looked up in the record, and at its source where that could be opened. A second reader then went through the result, and what that reading found is in here too.

**What the pages say**

- **The Japan bag.** Its page said that Nike describes the badge. The words, “a patch of two Eiffel towers flipped in opposite directions”, are the description of one photograph in Nike’s press release (its alt text), a detail of a hoodie’s sleeve. The article’s own text does not mention the badge. The page says so now, and says that the patch is taken for the badge on the bag by comparing photographs. So do the bag’s entry and its claim in the record (RPM-UNIT-003, RPM-SOURCE-162, RPM-CLAIM-028). The band is on one cuff of the jersey; the other says SKATE (RPM-SOURCE-123). The entry of 25 December, below, put it more strongly than that.
- **2013 and 2014.** The history set “The name” under 2013. The model turns up in 2013, the name by the spring of 2014. The heading is now “The model before the name”, and the paragraph on the name has an address of its own, `/history/#y2014`.
- **The oldest page with the name.** The essay said May 2014, the other pages the catalog for summer 2014. Both are right. The catalog prints no date: a mark beside the bag, 4-1, is read as delivery from April 1, and no page gives the catalog a year of its own any more. The magazine post is dated by its address, around May 5. The essay keeps its sentence on the oldest dated page and names the catalog beside it; the first page, the history and Which RPM is it say how the catalog is dated.
- The history spoke of one dealer catalog. There are several by now, and it no longer counts them.
- **Stitched panels.** Which RPM is it dated them from 2014, the first page from 2015. The catalog that shows them is of November 2014, for fall 2015. Which RPM is it gives 2015 now and names the catalog, and the first page says what its four years are: the first in which a front is known to have been sold, or made for sale.
- **Photographs.** About said that each bag’s page shows its photograph as it was taken. Measured: of the six cut-outs on the walls, three are darker than the photographs they were cut from, one is lighter, one is as its photograph, and one is cut from a photograph that is not on its page. About and each bag’s page now say what was done to the picture on the wall. About also says that the photographs under it are copies made for the site, not the camera’s files, and names the two bags whose photographs have lost their room as well. The cut-outs themselves are as they were.
- **In the research files** a source’s photographs were said to be on Nike’s server whenever the source was Nike’s, also where the catalog is known from a copy on a shop’s. The page now names the server each photograph is on.

**Finding a bag**

- The field in the rail was a link that looked like a field. It is a field now: what is typed there goes on in the search, and so does a word put together from several keys, as in Japanese. On a phone its place is taken by a button, as before. Without scripts no search can answer, so no field is shown, and Which RPM is it says where a code can be looked up.
- **Identify yours** leads to Which RPM is it from three more places: under the wall on the first page, beside the search on the wall of bags, and in the search itself.
- The band over the wall of bags has one strap from a tablet up and two under that, whatever its count says. Before, it grew to three straps on a phone as soon as a color was chosen, and in a window 577 to 697 pixels wide, with a search or a model chosen up to 762, its field ran out of the page at the right. Where room is short the count shows “43 of 75” and leaves “bags” to be said.
- Which RPM is it was wider than the screen of a phone narrower than 372 pixels. Its heading fits now.
- The research files’ own search takes a code as a label prints it, BA2037 330, and finds a logged bag by Nike’s name for its color.

**The research files without scripts**

- New: `/research/records/`, written by `build.py`: every unit, code, source, claim and gap on one plain page, each with an address, such as `/research/records/#RPM-SOURCE-137`. A claim that no longer stands says so beside its number. The session log and the old register of before October 2026 are not on it. The research files point to it before any script has run.

**Smaller things**

- On the first page only the cover has letters as large as the cover’s: the straps of Black on black and Look inside are as high as their neighbors now.
- The essay’s own typeface is sent for with the page. Before, its lines moved a little when it arrived.
- On a fast line, pictures further down a page are sent for from three screens away, so that a quick scroll finds fewer empty places. Not on a slow line, where it would hold up what is needed first.
- About says what to photograph and what each of the two ways to send it does, and both ask under which name the photographs may be shown.
- On the first page, in a low and wide window, the last words of the cover ran under its strap. They step aside now, the last sentence first.
- Going from a bag to the research files no longer leaves an error behind in the browser.
- The tests measure a page against the screen’s own width. Before, they could not see a page that a phone shows smaller because it is too wide.

In the record itself: the entries of RPM-UNIT-003 and RPM-SOURCE-162, the note of RPM-CLAIM-028 and a session of 26 December. No date, code or status changed.

To go back: revert this commit and run `build.py`.

## 2026-12-26: the front page, finished

Same page, same order, same words but for one. What changed is how it is made.

- **The rack of seventy-five.** Every bag is a picture of its own now, hangs whole in every window, and throws a shadow. Before, three to five long pictures were packed with all of them, and a low window cut the bags in half. The drawn ones have folds, thread and cast shadows (`scripts/hang.py`); their colors are the ones on record, as before. No two hang quite alike.
- **The ones nobody has photographed** hang at its end as paper patterns, with the lines of their model and their code. Before, they were blank outlines. The sentence under the rack says "paper" instead of "dashed".
- **One light for the photographs.** They were taken in different rooms, and side by side it showed: the Japan bag was brown, the straps of the navy one went from cream to lilac. On the front page black nylon is black now and one color is one color (`scripts/light.py`). Nothing is painted, and creases, lint and wear are where they were. The photographs in the archive, the pages of the bags and the research files are untouched. About says so.
- **Shadows** behind every bag that is cut out, all from one lamp, and a little light on the walls.
- **The straps are cloth**: woven in the rows of their letters, rounded, pulled in at the stitches (`cloth/webbing.webp`, 12 KB).
- The four years cut from cloth come in two sizes, so that a phone no longer loads the large one.
- **On paper** all seventy-five are there. Before, 57 were: the last rail was cut off. And the board lies under its straps, wherever the page was scrolled to.

To go back: revert this commit and run `build.py`.

## 2026-12-25: a date of its own

- Every page says at its foot when the archive was last updated, and in its code as well. Google had taken a date off a bag's label, July 15, 2019, for the date of the front page. The day comes from the newest entry of this file.
- "What does RPM stand for?" said that no source tells. One does: a skate shop, No-Comply in Austin, writes "Revolutions Per Minute" (RPM-SOURCE-163). It gives no source, and nothing by Nike that explains the name has been found.

To go back: revert this commit and run `build.py`.

## 2026-12-25: two Eiffel Towers

- **In the record:** the second tower on the badge of the Japan bag (RPM-UNIT-003, FN4765-010) is the Eiffel Tower too, upside down. Nike says so itself, in its press release of May 1, 2024 on the kits for the Paris Olympics (RPM-SOURCE-162). The same page shows the JAPAN band on the cuff of the jersey, so both are dated there, a year after the bag was made.
- The front page, the bag's page and the history say it. They also say "a year" now where they said fourteen months: that was the time until the kit went on sale, not until Nike showed it.
- The bag's page names the one open question its label asks: what SS after the factory code means. No other label in the archive has it.
- Who the bag was made for stays open (RPM-CLAIM-028).

To go back: revert this commit and run `build.py`.

## 2026-12-25: easier to find

- **A new page, `/which/`: Which RPM is it?** How to read the label, with a field for the code on yours. Without a label, the straps: four fronts, with their years and every model that wears them. Below that, short answers to what people ask: Nike SB, Sportswear or RPM 2.0, whether it is still made, how old, how big, what RPM stands for, the Buzz Lightyear, the price then, and what the archive cannot tell. Every bag in the archive is in one of the four groups, or named under them.
- **Every page says in its title what it shows.** "BA5403-010, Black" is now "Nike SB RPM backpack BA5403-010, Black". A bag whose sources do not print RPM is titled "Nike SB backpack", the three of Doernbecher Freestyle by that name, and the duffle and the waist pack as what they are.
- The sitemap lists the pictures as well, and the large picture of a bag has a name for whoever cannot see it.
- The research files say in the page's code that they are a data set, what is in it, and where the five tables are.
- On paper the names of the pages, and the chapters of the history without a bag, are black on white again. They came out white on white, or dark on dark.
- The front page carries a code by which Google Search Console knows that the site is its keeper's. It has to stay there (`GOOGLE` in `scripts/build.py`).
- Links to the new page: at the foot of every page, on the front page under the four fronts, on the wall of bags, in About, and where the search meets a Sportswear number.

- A light line no longer shows through where the two pieces of a page's name meet, as it did in "How the RPM changed" at some window sizes.

Nothing in the record changed, and nothing else about the look of the other pages.

To go back: revert this commit and run `build.py`.

## 2026-12-25: the opening ends on one point

- The name of the wall stands there whole the moment the halves are out. Before, it began to appear only then, and needed 35 pixels more.
- It stays right under the navigation for one more notch of a wheel. Before, the first small step on pushed it half under.
- Open, the keyboard and a link to the wall all lead to that point. Only scrolling stops Open on the way. Before, a second click, any key or a single pixel from a trackpad did, and left the name pale or missing.
- From 1440 pixels of width on, the strap of the cover came back a little soft. It is as sharp as at first now.

To go back: revert this commit and run `build.py`.

## 2026-12-25: the opening, in one movement

Only the way from the cover to the wall behind it. Both look as they did.

- It opens within half a screen instead of one and a third, and rests on a clean picture wherever one stops. The words fade in place, the strap lets go in one piece, the halves part along the seam, and the name of the wall comes when nothing covers it any more. Before, half of all stops showed cut words.
- No bag comes out under a pointer that rests, and none can be clicked or reached by keyboard while the cover is over it.
- Open leads to the open wall by the same movement, in 0.8 seconds, and a wheel, a finger or a key stops it. By keyboard it hands the focus to the name of the wall and gets it back on the way to the top.
- The cover cannot slip any more. What was only hidden inside it could still be scrolled by the browser, to bring a link into view, and stayed so.
- A link to `/#all` finds the wall open. Before, it found the cover closed.
- In a window that changes its size the bag stays as far open as it was.
- For whoever wants less movement the wall follows the cover, as before, and Open leads straight to it.
- The two pictures of the cover go down to the ends of the loose straps now, because on a phone the whole bag shows for a moment. Nothing of that is seen while the cover rests.

To go back: revert this commit and run `build.py`.

## 2026-12-25: the cover straightened, and the badge on the Japan bag

- The two halves of the bag on the cover meet. Handle, rim and all seven rows of webbing lie at one height, and the bag hangs plumb. Before, only a few rows met, and the handle and the rim were 50 to 70 pixels apart.
- In a low window the bag on the cover gets smaller, so that the strap lies under the first row of webbing and not across the raised mark.
- The red closet door is gone from the front page. On the cover the black half hangs on the wall and the tan half on loden, a shade of its own. The Japan bag hangs from the strap by its handle, on the red of its flag, and the two bags on the catalog page of 2007 stand on plain grey. The bags' own pages show the photographs as they were taken.
- `scripts/cover.py` makes both halves of the cover from the two photographs: it stretches each a little up or down until they meet halfway. About says so.
- On a desktop screen the cover's two pictures weigh half of what they did, 188 KB instead of 388.
- **In the record:** the badge on the side pocket of RPM-UNIT-003 (FN4765-010), photographed close up. It shows the Eiffel Tower and a second tower. The same badge is on the sleeves of the kit Nike SB made for Japan's skateboarders in Paris in 2024, right above the same JAPAN band (RPM-SOURCE-161), and on the back of the American team's jacket (RPM-SOURCE-159). Nike SB asked for the crests of these kits in 2023, the year on the bag's label (RPM-SOURCE-160). RPM-CLAIM-027 and -028 have more to rest on and stay open, because Nike's page of the collection lists no bag. The front page, the bag's page, the history and About say what the badge shows.

To go back: revert this commit and run `build.py`.

## 2026-12-25: the bag opens

The front page again, from the beginning, and the other pages in the same look. Nothing in the record changed.

- It opens with the black and the tan BA2037 joined along their seam, and the words "Before it was RPM." on a strap across both. Scrolled, the two halves part, and behind them hang all seventy-five colors. Point at one, run along a rail with a finger or the arrow keys, and it comes out with its name, code and date.
- The headings are woven into straps, the way JAPAN is woven into the webbing of FN4765-010: a typeface of the site's own, RPM Webbing, made by `scripts/weave_letters.py` from Archivo. League Gothic is gone.
- New on it: a board drawn to scale under the straps of the navy bag, the black bag with six close-ups, NIKE SB in the padding of a back, three linings, two catalog pages side by side with the archive's own photographs in the older one, and the question who the Japan bag was made for. The eight marks stay.
- Behind the archive: Tamir Segal says who he is and how it began, in a few lines on the front page and a few more at the top of About. The site names him in full.
- Get in touch: a place for questions, corrections and stories, on the front page and at the top of About. An address of the archive's own is prepared and will show there and at the foot of every page once it works (`MAIL` in `scripts/build.py`). Reddit and GitHub stay.
- What a shared link shows is new: the picture, the title and the line below it. There are icons for browsers and phones that cannot read an SVG, and the icon is the bag of the front page.
- The search knows the word flecktarn.
- The first screen comes twice as fast on a slow phone line, 2.1 seconds instead of 4.1. Its two photographs weigh less than half: browsers that can read AVIF get them that way (`scripts/avif.py`), the others as before.
- "The pack underneath stays much the same" is gone. Seven rows of webbing show on the bags of 2007 to 2014, five on those of 2019 and 2023, and the page says that instead.
- The other pages have the walls and the letters of the front page. Every still was drawn again on its new wall; no bag was changed. Photographed bags are no longer lit by the lamp of the scene, which turned black nylon grey.
- Gone from the front page: the seam to pull, the rail of strips, the bands of details, the row of labels, and the empty frames on the catalog pages.
- New: `fonts/rpm-webbing.woff2`, `scripts/weave_letters.py`, `pictures/rack/`. Rewritten: `home.css`, `home.js`, `scripts/home.py`, `scripts/home_pictures.js`, `docs/creative-direction.md`.

To go back: revert this commit and run `build.py`. The page before it is in `0396ca7`.

## 2026-12-25: a new front page

The home page was a summary. Now it is a page to look at. Nothing in the record changed, and no other page did.

- It opens with one bag made of two photographs: the black BA2037 and the tan one, joined along the seam down the middle. The rows of webbing run on from one to the other, and the seam can be pulled to either side.
- What changed on the front is one strap across four bags, close up and to one scale, over the year each front first turns up.
- Every color hangs on one rail. Point at a strip, slide it under a thumb or run along it with the arrow keys, and its bag hangs there: a photograph where the archive has one, a drawing where it does not, an empty outline where nobody has photographed it.
- Details in bands: buckles, zip pulls, the base four times, the webbing, eight marks. Most open the photograph they were cut from.
- The seven labels read so far, how to read one, and two of Nike's catalogs in words. In 2007 the bag is an "SB Backpack"; the oldest document found that says RPM is of summer 2014.
- The page says where a cut-out was touched: the tint of the room is evened out in some, and a loose strap left out here and there.
- A layout of its own for a phone, upright and on its side, and for a tablet. Tested from 320 pixels to 2560, with a mouse, by touch, from the keyboard, without scripts and on paper.
- New: `home.css`, `home.js`, `scripts/home.py`, `scripts/home_pictures.js`, `photos/home/`, `pictures/rail/`, two typefaces, `docs/creative-direction.md`.

To go back: revert this commit and run `build.py`. The page before it is in `80a07a6`.

## 2026-12-23: a gold one from the thread

officerbradswerve posted photos of a bag under the archive's post on Reddit. Its tags could not be found, but the print tells whose design it is.

- BA6362-707, gold and black, designed by Donovon Dinneen for Doernbecher Freestyle 2018. The print says "protect" in Chinese characters, as his hero Donoku does in the hospital's words, and the raised letters on the back begin DONO. A shop page gives the code. Seventy-five colors now.
- No page calls it an RPM, and its patch says Nike, not Nike SB. It is in by its build: seven rows of webbing, the second and the sixth behind the board straps.
- Its front mixes two that were known apart: a stitched panel on the upper strap, a patch on the lower one. The scene can draw that now.
- A reader's photos of a bag without its label have a place in the record (`reader_photograph`).
- Where the scene cannot be lit, a printed number now has its print down to the foot.

## 2026-12-23: a closer look at the pictures

Three rounds over the graphics, from a phone of 320 pixels to a screen of 2560. No color and no construction was changed.

**The drawings**

- A bag at rest is drawn as fine as the screen can show, and its edges are smoothed. On a phone it used to be drawn at two thirds of that.
- The front bulges, the cloth sags between the straps, handles bend, and black nylon catches the light. All 74 pictures are drawn again.
- On phones and tablets the strips of cloth have a weave, raised straps and seams in each bag's own thread. They were flat bands.

**The photographs**

- Every row of photographs stands level, and none is cropped for it. Front, back and label hang in one row across the page.
- The label close-ups of BA2037-330, BA2449-089, FN4765-010 and BA4592-462 are cut again from the largest photograph kept. The materials label of DR5074-410 is as close as the label beside it.

**The pages**

- On small phones the long names on the wall ran over the numbers, and the search box covered the color buttons. Neither does now.
- The first page fills a tablet held upright, the history shows all its years there, and its bags hang larger.

## 2026-12-23: every picture says what it is

The outside review asked that a drawing stay recognizable as one when it is seen away from its page.

- Each bag on the walls now carries a small label: Photograph, Drawing or Outline. Until now only a bag's own page said so.
- The label is in the picture files as well, so a shared link or a saved picture carries it too.
- The bags hung in the history carry it, and the first page says that its four are photographs.

## 2026-12-23: a label from April 2022, and Coley's Doernbecher

KonzuWerkz answered the archive's post on Reddit with the labels of a bag, and with finds from eBay.

**New**

- DR5074-410 has its label: made in April 2022, factory EGN, in Vietnam. It is the second bag from a reader and the second label with EGN. Only the labels are photographed, so the bag stays a drawing.
- FD9686-405, blue and yellow, designed by Coley Miller for Doernbecher Freestyle after the basketweave of the Klamath Tribe. A hangtag puts one in July 2022. No page of Nike's calls it an RPM; it is in by its build. It stood in the old register, without a source, until now. Seventy-four colors now.

**Corrected**

- The history said that every label but one says ESM. Two say EGN now.

## 2026-12-22: a navy one from August 2014

T. Segal photographed another bag of the archive's own: BA4592-462, made in August 2014, factory ESM. It is the first BA4592 here read from its own label.

- It hangs as a photograph now, in place of the drawing, with its front, back and label.
- It moves back from March 2015, when a shop had it, to August 2014.
- **Corrected:** its front is very dark navy, not black. That had been read off a small shop photo.

## 2026-12-22: saving more of the sources

The new pages of the day got their copies at the Internet Archive, and so did older ones that had none. 110 of the 148 sources have one now.

- Nike's Summer and Holiday 2014 catalogs, the two oldest Nike documents found with the name RPM, had no copy there. Now they do, and so do the four pages of the Korean shop.
- Sneaker News had the code BA2948 in its image names from the start: a copy made on October 19, 2009, four days after the article, has all three in it.
- Copies from 2010 and 2014 of the two blogs that show the turquoise bag of 2009 were there already.
- The photographs behind 60 of the sources are kept too. The bag pages link to those copies, for the day a shop takes its own down.
- What has no copy: eBay, Supersklep, Super-Shop, bol.com and Nike Brazil still turn the Internet Archive away. Black Sheep's page answers with an error.

## 2026-12-22: the bags of 2009

The addresses that were missing from the outside review arrived, and each page was opened.

**New**

- **BA2948**, the Nike SB Backpack of October 2009, in black, khaki, purple and blue. The review had set the code aside as a Eugene. The photographs of Sneaker News (October 15, 2009) and RMKstore (October 13) show the build of the first RPMs without the elephant print, and the Eugene beside it under another number. Nobody called it an RPM in 2009. T. Segal ruled that it is one, by its build.
- **BA3280-061**, black with red straps, from a Korean shop. The same build and the same ruling. No page gives it a date.
- Nike's catalogs for dealers for Summer and Holiday 2014 list BA4592 as the Nike SB RPM. The first of them is now the oldest Nike document found with the name.
- BA4592-033 and BA4592-677 hung as empty outlines. The catalogs picture them, and they are drawn.
- Seventy-three colors now, ten of them still outlines.

**Corrected**

- The elephant print was gone by October 2009, not by January 2013. The first page, the history and the essay now say so. On the first page the plain buckles begin in 2009.
- The gap in the record runs from January 2010 to January 2013. It was thought to begin in March 2009.
- Backpack II and Black Ops are one bag: a blog of June 2010 prints the first name, and a photograph with the second in its file name shows the same bag in brown. The Korean shop has it in two colors, as BA4138 and BA3277. The review took those two for likely RPMs; both have the pocket on the front, and they stay off the walls.
- The oldest page found with the name RPM was a magazine of May 2014. The Summer 2014 catalog is older, for delivery from April.

**Not used**

- The dates that the review reads out of the Korean image names. They are noted with the sources as unverified.

## 2026-12-22: an outside review, checked

Another AI model (OpenAI Codex) reviewed the archive for T. Segal and sent its findings. Each was treated as a claim to be checked. What held is in; T. Segal ruled on the rest.

**New**

- Nike's own catalog for dealers, dated November 12, 2014, lists BA5130 as the Nike SB RPM and BA5131 as the Nike SB RPM Graphic, both new for the fall of 2015. It is the oldest Nike document found with the name RPM, ten months older than the store page that held the place.
- The same page pictures BA5130-001, BA5130-682 and BA5131-222. They hung as empty outlines and are now drawn.
- The history of 2010 to 2012 tells of a relative: a black Nike SB backpack of June 2010, most likely the one called Backpack II and later Black Ops. It has four rows of webbing, a round front pocket and slanted side pockets, so it is not counted as an RPM and does not hang on the walls.

**Corrected**

- When one of the research file's tables did not load, its page showed a warning and, below it, "No claims yet". Now it says that it is unavailable, and so does every page that would have counted or listed from that table. Each file is asked for twice before it counts as missing.
- A bag known only from resale pages now says so where its date would stand. Those pages have dates, but of the sale, not of the bag.

**Not taken over**

- The review calls four pictures in Sneaker News of December 2010 a black and a green Daypack, a green Black Ops and a Shuttle. On that page they show the Shuttle and its pouch. The green backpack is on two others and has no board straps.
- Dates read out of the names of image files at a Korean shop. The sum is right, but it dates a file, not a bag. The addresses of the shop, and of Nike's catalogs for Summer and Holiday 2014, did not come with the review, so none of these is in the record yet.

## 2026-12-20: tidied up

**Corrected**

- The page for BA5403-712 said "Color unknown", gave no date and said that no photo had turned up, though the record had a date and a shop page with photographs. The Russian shop had been entered as a resale listing, and the site passes over the dates of those. It is a shop.
- Supersklep's page for the bag, opened today, prints the code and the name, Chutney / Sail. The bag's page now gives the name and links to the shop's photographs, front and back. The number 712 had also been missing from the register of codes.
- `docs/Methodology.md` was never a method. It holds the notes behind the first edition of the Year Zero essay, with the tan bag's old number and the claim of a first sale, both since withdrawn. It is now `docs/year-zero-notes-2026-01.md`, word for word, under a line that says what it is.

**New**

- The README says who does what, and commits are made in the owner's name from now on, with Claude as co-author.

## 2026-12-20: a new colour, Chutney

BA5403-712, mustard gold all over with a black patch, from a shop page whose photographs date from October 2020. Sixty-eight colours now.

## 2026-12-20: send a bag on Reddit

Every "Send a photo" button now begins a Reddit message to u/tamir86, with the bag's code filled in. Most people who own an RPM are on Reddit already; GitHub needed an account few of them have. GitHub stays on the About page as the second way.

## 2026-12-20: Dublin Core, checked against museum practice

The file was held against Getty's crosswalk from its cataloging standards to Dublin Core, against CIDOC CRM and against Spectrum. Three things in it were wrong.

- A color was typed `Collection`, which is a gathering of things. It is now `crm:E99_Product_Type`, the pattern to which a series of like things is made.
- `provenance` is the history of a thing's owners, and held the name of its present holder. That name now stands under `crm:P50_has_current_keeper`.
- `rights` spoke of photographs in rows that describe bags. The photographs now have a file of their own, `research/dublin-core-photos.csv`: which bag each one shows, who took it, whose it is.
- What is lost: the bag file no longer says that a color has photographs on other sites. Its page still links to them.

## 2026-12-20: the essay, read again

A reader's review of the Year Zero essay was checked against the record, and T. Segal approved each change.

- Section III let the elephant print end in August 2008. The blog photo of March 2009, hung in the history the same night, still shows it, and the essay now says so.
- The worn figure on the label of the BA2449 is named in the opening, and section IV says what speaks for the 8 besides the reading in hand: the clean figures on the same label, and the sample of 2006, due early in 2007. It also says that none of this is proof.
- Section I says why the six figures are read as month and year, and section II that the tan bag is the one the catalog calls Loden.
- A line in the first person says why the archive was begun.
- The essay has a place in the top menu where the screen is wide enough for a fourth link. On phones and tablets it stays in the menu at the foot.

## 2026-12-20: Dublin Core

The archive can now be read by library and museum catalogs: `research/dublin-core.csv`.

- It follows the DCMI Metadata Terms, with a row for each of the 67 colors, for each of the five bags whose labels have been read, and for the turquoise one of 2009, which gets a number of the archive's own, RPM-NOCODE-001.
- Made, on sale and first seen stand in three fields. Estimated dates carry a tilde. What is inferred is written clean, and the note column says so.
- Its values are codes, digits and single words. The first version, online for less than an hour, said more and in sentences: descriptions, links and the dates of pages are now left to the pages themselves.
- The kinds of bag carry their numbers in Getty's Art & Architecture Thesaurus.
- The builder writes the file from the record, so the two cannot drift apart, and it stops when a date, an identifier or a separator in it would be wrong. The README says what each value stands for.
- The pages of the bags that hang as photographs now say which front they have, like the others.

## 2026-12-20: a bag from 2009

The history had nothing between August 2008 and January 2013. Now one bag stands there, turquoise with yellow straps and red elephant print.

- A blog post of March 15, 2009 shows it, front and back, on pre-order at a shop called Kix-Files. It is built like the first model, and it hangs on a wall of its own in the history, over its year.
- It is drawn from that photo, and the page links to it. The drawing can now put elephant print on the base and the strap ends alone.
- Sellers call it the Buzz Lightyear, a name that also belongs to a bigger Nike SB bag, the Eugene. A search for the name or for 2009 leads to the history.
- No label of one has turned up, so its code is not known. It is not counted among the 67 colors and has no page of its own. BA2449 is a guess, and marked as one in the research files.

**Corrected**

- The history and the essay said that nothing from 2009 to 2012 had turned up. That now holds from the spring of 2009 on.

## 2026-12-20: the first bag from a reader

Skorm_55, on r/NikeSB, answered the archive's call for labels with a bag it did not have: BA5403-020, made in July 2019.

- It is the 67th color here, dark grey with a sea-green front. The label gives numbers only; two shops name the color Gridiron / Neptune Green / Light Cream.
- It hangs as a photograph, as the archive's own bags do, and its page says whose it is and who took the pictures. The room behind it is cut away in the two that showed one.
- The label ends in a factory code the archive had not met: EGN. Every label and hangtag read before it says ESM. The history tells it under 2019, and the search knows the letters.
- The README now says how to log a bag that somebody else holds: ask first, name the owner, cut away the room.

## 2026-12-19: saving the sources

Most of what this archive knows comes from shop pages, and shop pages disappear. Until today 24 of its 123 sources had a copy at the Internet Archive. Now 88 have one.

- 24 of the new links lead to copies that were there already, some of them for more than ten years. The other 40 were asked for today, among them the page of the Holiday 2007 catalog that shows the first two bags. Each was opened before it was linked.
- The old copies date five colors that had no date: BA5130-021, BA5130-234, BA5130-235, BA5130-677 and BA5131-011, all first seen in 2016. BA4592-462 goes back from July to March 2015.
- One of them kept a photo of BA4592-462 that the shop itself has lost. The bag hangs in color now, instead of as an outline.
- BA5130-234 had been drawn after one seller's dim photo. It is redrawn after the shop's own, front and back, which the Internet Archive kept: a warmer brown.
- 35 sources are still without a copy. eBay, Supersklep, Super-Shop, bol.com and Nike Brazil turn the Internet Archive away, and some pages are already gone.

**Corrected**

- The page for BA4592-462 said that a Czech shop's page was gone. Only its photo is.

## 2026-12-19: the essay, second edition

The Year Zero essay said more than the archive can show, and seven notes in its margin said so. Now the text itself says what is known.

- Year Zero is the oldest bag found with a date, a tan BA2037 made in April 2007. The essay no longer says that it was the first one sold.
- It explains how a bag is read: the label sewn inside is treated like the note a scribe leaves at the end of a manuscript, and everything said about the bag elsewhere is a witness to be weighed. Three labels stand in the text, cut down to their two lines of code.
- One word of the first edition turned out to fit better than it knew: the chassis. The straps across the front have changed three times since 2007, and the last bag dated here, from May 2023, still has every other part.
- The page opens on the grey wall of the first page, with the tan bag over its year. The yellow is gone.
- The first edition stays online, word for word, at `/essay/first-edition/`. Three notes are new. One confirms it: the gold box did start in the fall of 2007.

**Corrected**

- The history said that the oldest date in the archive is sewn into the tan bag. The oldest label is; the oldest dated page is of July 2006.

## 2026-12-19: four fronts

The home page is built again, around the one thing that dates an RPM at a glance: its two board straps.

- Four bags hang on one light grey wall, each over the year its kind of front first turns up, cut from its own cloth: elephant print (2007), plain buckles (2013), panels (2015), wide straps (2017). Under each, one line on what to look for, and a link to its chapter of the history. Above them a short introduction, below them the way to all the bags, and the rights.
- All four are photographs of bags in the owner's hands. One is BA2449-089. The green, the spotted and the desert camo are not logged yet, because their labels have not been read, so the page gives no code for them.
- The years are those of the fronts, not of the bags in the pictures, and the introduction says that they are the first ones found.
- The wall with the single bag, the rows of color and the sentence under them have left the page. The colors are on the page with all the bags.

**Corrected**, from the owner's photographs

- The straps of the first model do not run on the diagonal. They are sewn on level, and only sag when they are loose. What sets the early bags apart is the elephant print on the strap ends and on the base.
- The BA5130 and the BA5131 have no stitched plates where the straps should be. They have two straps like the others, and each carries a stitched panel; on the spotted camo bag the lower one hangs open. The history, the model pages and the bags' own pages now say so, and a search for "plates" still finds them.

## 2026-12-19: the first page

The home page is cut down to four things: one bag on its wall, all the colors, one sentence on what an RPM is, and the rights. It is under three screens long on a phone and two on a computer, where it was about nine and six.

- One bag stands for the archive: BA2449-089, black with elephant print, from its owner's photograph. Its number is cut from the same print, and its wall is now light grey, here and everywhere else. There is no yellow left on this page, down to the ring round a chosen color.
- The number, the headline and the button share their edges, and all three fit on the first screen, from a small phone to a wide desk. The number is now measured by its ink: browsers round the width of a letter, each in its own way, and it came out up to a hundredth too narrow or too wide.
- Gone from this page: the arrows, the shuffle button, the tag and the row of stripes on the first wall, the table about labels, the second search field, the four fronts, the row of bags to start with, and the lines on the essay. The bags' own pages keep their arrows, the search is in the strap at the top of every page, the fronts are the chapters of the history, and the essay is linked from there. How to read a label is now the first thing on the About page.
- The cut-out of BA2037-089 leaves out the loose strap that lies below the bag. The photograph on its page shows it, and the page says so.

**Rights**

- Every page ends with whose it is: © 2026 T. Segal, all rights reserved. The About page says what that covers: the texts, the data, the drawings and the archive's own photographs. It said before that no license had been given yet, which comes to the same.
- The code stays open under the MIT license, and the README now says which files that is. `CITATION.cff` had named MIT for the archive as a whole; that line is out.

## 2026-12-19: BA2449, August 2008

The fourth bag is logged, from its owner's photographs of both labels, the front and the back: RPM-UNIT-004, BA2449-089.

- It gives this model its first date; until now the archive knew it by name only. The label reads 082008. In the photograph the last digit fits an 8 as well as a 6, so it was read in hand, and the bag's page says so.
- Black, with grey elephant print on the base, the strap ends and the zip pulls. The materials label lists 10% leather, where both BA2037s list 10% polyurethane.
- It hangs from a photograph, beside the black BA2037. Both are number 089, so the number of this one is cut from the elephant print, drawn for the archive.
- The history gains a chapter, 2008, and the chapter after it no longer counts BA2449 among the codes without a date. Two of the notes beside the essay are brought up to date; the essay itself is unchanged.

**In the record**

- RPM-CLAIM-004, the order BA2037, BA2318, BA2449, now has labels at both ends. The middle is still undated, so it stays speculative.
- RPM-SOURCE-121, the olive bag on eBay, is now inferred to be a BA2449 and not a BA2037: the same materials and the same print in two tones.
- The pre-corpus row BA2049-089 stays, with a note. One of the two bags held under that number is this BA2449; the label of the other has not been read yet.

## 2026-12-19: the Japan bag

The third bag is logged, from its owner's photographs: RPM-UNIT-003, FN4765-010.

- Black, with the word JAPAN woven along one row of webbing and the flag on the upper strap. Its label reads 052023: May 2023, the latest date in the archive. No page that names the code or shows the bag has been found.
- The band is the one on the jersey of Nike SB's kit for Japan's skateboarders at the Paris Olympics (RPM-SOURCE-123). Whether the bag was part of that kit is open: the articles on it show no bag, and the label is fourteen months older than the kit (RPM-CLAIM-027, RPM-CLAIM-028).
- The history gains a last chapter, 2023. The home page names the earliest bag and the latest.
- A bag's page can show its back. Sources that bear on a bag without printing its code can be listed under "Where this comes from".
- Where a bag in hand has a label and another one's hangtag is known too, the label gives the date, and the hangtag is named beside it.

**Corrected:** the drawing of BA5131-210 had the wrong kind of camo. The print is spotted, in brown, green and sand.

## 2026-12-19: the tan BA2037

The second bag is logged, from its owner's photographs of both labels, the front and the back: RPM-UNIT-002, BA2037-330.

**What it changes**

- It is now the earliest RPM in the archive. Its label reads 042007: April 2007, two months before the black one and from the same factory.
- The tan's number is settled. The label reads 330. The essay and the old catalog say 222, earlier notes said 223, and the small scan of Nike SB's Holiday 2007 catalog had been read as 3?0.
- Its materials label lists 65% nylon, 25% polyester and 10% polyurethane, as the black one's does. No leather.
- There are two of them in the archive, with the same labels. The one on the wall has its front straps; the other is missing them. The day's photographs come from both, and the unit's notes say which is which as far as known.
- It hangs from a photograph on a wall of its own, the 64th, and BA2037 has a page as a model. The history and the row of four fronts on the home page begin with it.

**In the record**

- New: the unit, RPM-CLAIM-026 and a session row. RPM-CLAIM-001 now cites both bags. RPM-CLAIM-003 was worded with 222, so RPM-CLAIM-026 supersedes it; it stays listed.
- Notes brought up to date on the code BA2037, RPM-SOURCE-001, RPM-SOURCE-121 and RPM-GAP-002.
- The pre-corpus row BA2037-222 is retired, as the README lays down. Its note is quoted on the unit.

**Found the same day: the sample of 2006**

- A search for the new number turned up the Hypebeast post of July 25, 2006 that this site had called missing. It shows a black backpack sample that, apart from a small mark at the top, looks like the BA2037, nine months before the earliest label. It is entered as RPM-SOURCE-122, and linked, not copied.
- The first chapter of the history, the third note beside the essay and four rows of the record said that it had not been found. They now say what it shows.

**Kept**

- The Year Zero essay, word for word. The correction stands in the note beside it.
- Addresses and searches for BA2037-222 and BA2037-223 lead to BA2037-330.

## 2026-12-19: the exhibition

Release `exhibition-2026-12-19`, first published as commit `86511ff`. The site becomes a public exhibition, with the research files frozen behind it.

**New**

- Every bag has a page of its own with its own address, title, description and picture, 63 in all, and every model with more than one color has one too. Search engines can read them; they work without scripts.
- A search that takes a code the way a label prints it, part of a code, a color, a year or a word, and has an answer for a code it does not know, a misread digit, or the date line typed by mistake.
- A collection page, hung by color, model or year, and narrowed by a group or a word. Its state is in the address, so a view can be shared.
- A history in nine chapters, 2006 to 2022.
- The drawings follow the photographs more closely: buckled straps, stitched plates or wide straps, the pockets, the rows of webbing. Bags with the same kind of front still share one outline.
- An about page: how to read a date and a drawing, what is in and what is not, corrections, how to send in a bag, who owns what.
- `scripts/build.py`, `scripts/draw.js` and `scripts/test_site.js`.

**Kept**

- The painted walls, the numbers cut from the bags' own cloth, the webbing, the swinging bags. On the Windows laptop tried here, the first wall now takes half a second to prepare instead of three.
- `corpus/`, `legacy/` and `docs/Methodology.md`, to the byte.
- The scholarly version of 18 December, at `/research/`.
- The Year Zero essay, word for word. Seven numbered notes now stand beside it.
- Older addresses lead to the same things at their new place.

**Corrected, so that the pages agree with the record**

- BA2037-089 is called the earliest one found, not the first one.
- It was shown as sold under the name "Nike SB RPM Backpack". The 2007 catalog calls it "SB Backpack"; no dated page found so far says RPM before May 2014.
- "Sold as" no longer repeats the titles of resale listings.
- BA5403-234 had no date. A buyer's review of January 7, 2019, already in the record, gives it one.
- The introduction to the research files said prototypes existed in 2006 and that BA2037 was the first RPM sold. It now says what the record supports: the earliest one documented so far.
- The note above the essay in the research files called its four claims speculative; two are open, with evidence logged.
- The top strap of the BA4592-893 drawing was pale all over. The photograph shows a pale line along an orange strap.

**Put off:** see [docs/roadmap.md](docs/roadmap.md).

### Going back

The version before this one is commit `80fe731`.

```bash
git revert --no-edit 80fe731..HEAD
git push origin main
```

This undoes everything since, puts the old site back and keeps the history. The record in `corpus/` is the same in both.

## 2026-12-18: a plain catalog

Commit `d7bf2a0`. Every bag on its own painted wall, on one page.

## 2026-12-18: the scholarly version

Commit `67e7b02`. Units, sources, claims and gaps, with a General and a Scholarly mode. Now at `/research/`.
