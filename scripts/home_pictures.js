#!/usr/bin/env node
/* Cuts the pictures of the home page. Every one comes from a photograph in photos/, by the table below: which photograph, and
   which part of it. They are cropped, made smaller and put into one light, because they were taken in different rooms (scripts/light.py).
   Nothing is painted in. The photographs themselves and every other page are not touched by it.

     node scripts/home_pictures.js                 all of them (about a minute)
     node scripts/home_pictures.js photos          only the crops, into photos/home/
     node scripts/home_pictures.js rail            every bag by itself, with nothing behind it, into pictures/rail/ and, small, into pictures/rack/ (scripts/hang.py lights them)
     node scripts/home_pictures.js rail BA5403-010 this bag alone
     node scripts/home_pictures.js rack            the order in which they hang, pictures/rack/rack.json
     node scripts/home_pictures.js years           the four years cut from cloth
     node scripts/home_pictures.js share           what a link to the home page shows, photos/share-home.jpg: the top of the page as built, and one to /which/, photos/share-which.jpg
     node scripts/home_pictures.js icons           favicon.ico and apple-touch-icon.png, for browsers and phones that cannot read icon.svg

   Run scripts/build.py first when a bag is new, then this with rail and rack, and build.py again: it reads photos/home/pictures.json and
   pictures/rack/rack.json for the sizes and the order. Needs Playwright (npm i playwright), like scripts/draw.js. */
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'photos', 'home'), RAIL = path.join(ROOT, 'pictures', 'rail');
const args = process.argv.slice(2), only = args.filter(a => /^[A-Z]{2}\d{4}-\d{3}$/i.test(a)).map(a => a.toUpperCase()), jobs = args.filter(a => /^(photos|rail|rack|years|share|icons)$/.test(a)), wants = j => !jobs.length || jobs.includes(j);
const UNIT = n => `photos/construction/RPM-UNIT-00${n}-bag.jpg`, CUT = n => `photos/construction/${typeof n === 'number' ? `RPM-UNIT-00${n}` : n}-cutout.webp`, LABEL = n => `photos/web/RPM-UNIT-00${n}-label.jpg`;

/* What the lamp did to each of them, for scripts/light.py, which says what the words mean. `same` are places in the photograph itself where a white
   label, a flag or the two straps of one color show; `cloth` is black nylon, or the black webbing of a camo bag. Read off the photographs on 26 December 2026. */
const PAPER = '#f0ece2', black = (far, more) => ({ even: [0.9, 0.15, far], cloth: '#2a2a2c', under: 100, black: 12, curve: 1.08, stops: 0.12, ...more }), FLAG = { same: [[642, 617], [805, 623], [637, 701], [800, 715]], color: PAPER, near: 900, black: 8, curve: 1.05 };
const LIGHT = {
    [CUT(1)]: black(90, { black: 16 }), [CUT(2)]: { even: [0.65, 0.3, 95], black: 5, curve: 1.05, stops: 0.1 }, [CUT(3)]: black(90, { even: [0.8, 0.15, 90], under: 78, black: 7, curve: 1.06 }), [CUT(4)]: black(90, { black: 6, curve: 0.98, stops: 0.2 }),
    [CUT(5)]: { even: [0, 0.2, 110], black: 6, curve: 1.06, stops: 0.12 },                                    // two colors of cloth: which of them the lamp made and which the dye cannot be told apart
    [CUT(6)]: { same: [[40, 895], [100, 870], [215, 378], [265, 392], [335, 425], [440, 410], [550, 330], [610, 310], [215, 868], [310, 900], [450, 908], [570, 860], [635, 825], [700, 800], [820, 800], [190, 182], [204, 150], [225, 135], [375, 68], [465, 68]], color: '#b4d0dc', near: 90, black: 4, curve: 1.04 },
    [CUT('green-camo')]: { even: [0.7, 0.2, 120], cloth: '#262625', under: 52, black: 5, curve: 1.04, stops: 0.15 }, [CUT('spotted-camo')]: { even: [0.7, 0.2, 120], cloth: '#262627', under: 52, black: 6, curve: 1.04, stops: 0.1 }, [CUT('desert-camo')]: { even: [0.6, 0.35, 120], black: 4, curve: 1.04, stops: -0.12, dye: 0.95 },
};

/* name: [the photograph, [left, top, width, height] of the part in its own pixels, the widths to keep, what else]
   A width larger than the part itself is never made: nothing is blown up. One without a `light` is shown as it was taken: those that other pages show too, the
   collector's hand, and the lining of the tan bag, whose label lies under a lamp and the thumb on it at a window. */
const PHOTOS = {
    // The cover: the left half of a black bag of 2007 and the right half of a tan one, upright and level. scripts/cover.py makes both from the photographs.
    'cover-black': ['photos/cover/black.webp', [0, 0, 752, 2545], [440, 752], { avif: true, light: black(140, { black: 14 }) }],
    'cover-tan': ['photos/cover/tan.webp', [0, 0, 602, 2240], [400, 602], { avif: true, light: { even: [0.85, 0.3, 90], black: 5, curve: 1.05, stops: 0.05 } }],

    // The black one whole, as it was photographed: scaled and turned until it stands upright, not bent, and the room behind it cut away along
    // the edge of its cut-out (`onto` and `mask`: a matrix for the photograph, and where its cut-out lies in it).
    'whole-black': [UNIT(1), [115, -10, 1230, 1750], [620, 930, 1396], { onto: [0.878416, 0.061521, -0.061521, 0.878416, 81.089, -196.1253], mask: [CUT(1), [1.5654, -0.115, 0.115, 1.5654, 61.5259, 212.5401]], native: 1396, avif: true, light: black(150) }],

    // Built to carry a board: the navy bag of 2014, whose two board straps are light blue.
    'board': [CUT(6), [0, 0, 873, 1400], [480, 873], { light: LIGHT[CUT(6)] }],

    // What changed: the upper board strap of each front, all to one scale, and the four bags whole. pages/which.html shows the straps as they were taken.
    'strap-2007': [CUT(4), [146, 218, 474, 395], [360, 474]],
    'strap-2009': [CUT('green-camo'), [165, 300, 450, 375], [360, 450]],
    'strap-2015': [CUT('spotted-camo'), [157, 272, 516, 430], [360, 516]],
    'strap-2017': [CUT('desert-camo'), [172, 346, 530, 442], [360, 530]],
    'upper-2007': [CUT(4), [146, 218, 474, 395], [360, 474], { light: LIGHT[CUT(4)] }],
    'upper-2009': [CUT('green-camo'), [165, 300, 450, 375], [360, 450], { light: LIGHT[CUT('green-camo')] }],
    'upper-2015': [CUT('spotted-camo'), [157, 272, 516, 430], [360, 516], { light: LIGHT[CUT('spotted-camo')] }],
    'upper-2017': [CUT('desert-camo'), [172, 346, 530, 442], [360, 530], { light: LIGHT[CUT('desert-camo')] }],
    'front-2007': [CUT(4), [0, 0, 873, 1500], [400, 640, 873], { light: LIGHT[CUT(4)] }],
    'front-2009': [CUT('green-camo'), [0, 0, 873, 1500], [400, 640, 873], { light: LIGHT[CUT('green-camo')] }],
    'front-2015': [CUT('spotted-camo'), [0, 0, 873, 1500], [400, 640, 873], { light: LIGHT[CUT('spotted-camo')] }],
    'front-2017': [CUT('desert-camo'), [0, 0, 873, 1500], [400, 640, 873], { light: LIGHT[CUT('desert-camo')] }],

    // Look again: one black bag of June 2007, close up, at the full size of its photograph. And the back of another, turned so that it can be read.
    'near-mark': [UNIT(1), [900, 455, 360, 270], [360], { light: { black: 12, curve: 1.08, stops: 0.1 } }],
    'near-print': [UNIT(1), [1060, 700, 360, 270], [360], { light: { black: 12, curve: 1.08, stops: 0.1 } }],
    'near-buckle': [UNIT(1), [540, 960, 360, 270], [360], { light: { black: 12, curve: 1.08, stops: 0.1 } }],
    'near-hook': [UNIT(1), [300, 1060, 360, 270], [360], { light: { black: 12, curve: 1.08, stops: 0.1 } }],
    'near-pull': [UNIT(1), [1270, 1270, 360, 270], [360], { light: { black: 12, curve: 1.08, stops: 0.1 } }],
    'near-base': [UNIT(1), [860, 1770, 360, 270], [360], { light: { black: 12, curve: 1.08, stops: 0.1 } }],
    'back': [`photos/construction/RPM-UNIT-005-back.jpg`, [238, 440, 1022, 452], [640, 1022], { onto: [0, -1, 1, 0, 0, 1362], light: { even: [0.7, 0.25, 120], black: 12, curve: 1.2, stops: 0.12, dye: 0.7 } }],

    // How eight of them are marked, in the order of their dates. All to one shape, none blown up.
    'mark-tan': [UNIT(2), [900, 325, 140, 100], [140], { light: { same: [[912, 336], [1025, 410]], color: '#8a7456', near: 900, black: 6 } }],
    'mark-black': [UNIT(1), [960, 531, 168, 120], [168], { light: black(150) }],
    'mark-cement': [UNIT(4), [715, 285, 140, 100], [140], { light: { same: [[728, 300], [842, 362]], color: '#2e2c2b', near: 900, black: 14, curve: 1.08 } }],
    'mark-navy': [CUT(6), [421, 180, 102, 73], [102], { light: LIGHT[CUT(6)] }],
    'mark-green': [UNIT(5), [716, 537, 146, 104], [146], { light: { same: [[728, 560], [850, 628]], color: '#2a2823', near: 900, black: 10, curve: 1.05 } }],
    'mark-japan': [UNIT(3), [520, 1290, 280, 200], [280], { light: FLAG }],
    'mark-spotted': [CUT('spotted-camo'), [462, 338, 126, 90], [126], { light: { black: 20, curve: 1.1, dye: 0.6 } }],
    'mark-desert': [CUT('desert-camo'), [503, 397, 134, 96], [134], { light: LIGHT[CUT('desert-camo')] }],

    // Look inside: three linings, and the label sewn to each.
    'lining-tan': ['photos/labels/RPM-UNIT-002-composition.jpg', [470, 0, 1697, 2263], [640, 880, 1130]],
    'lining-navy': ['photos/labels/RPM-UNIT-006.jpg', [0, 0, 1512, 2016], [640, 880, 1130], { light: { same: [[855, 379], [665, 675], [665, 864], [784, 1054], [570, 1231]], color: PAPER, near: 900, black: 5, curve: 1.02, stops: 0.12 } }],
    'label-navy': ['photos/labels/RPM-UNIT-006.jpg', [330, 1096, 920, 920], [460, 920]],      // its foot, with the two lines that say which bag it is, for pages/which.html
    'lining-japan': ['photos/labels/RPM-UNIT-003-composition.jpg', [330, 0, 1697, 2263], [640, 880, 1130], { light: { same: [[1576, 1276], [1762, 877], [646, 1276], [1416, 1594], [1921, 611]], color: PAPER, near: 900, black: 4, stops: 0.2 } }],

    // On paper: the two bags of the catalog, as they look now.
    'page-wide': [UNIT(1), [380, 470, 1190, 700], [480, 820, 1190], { light: { black: 12, curve: 1.08, stops: 0.1 } }],
    'page-black': [CUT(1), [60, -30, 860, 796], [320, 640], { light: LIGHT[CUT(1)] }],
    'page-tan': [CUT(2), [25, -30, 860, 796], [320, 640], { light: LIGHT[CUT(2)] }],

    // Who was this one made for? The whole bag, and two things on it close up. The badge is turned until it lies level.
    'japan': [CUT(3), [0, 0, 873, 1500], [436, 640, 873], { light: LIGHT[CUT(3)] }],
    'near-badge': [`photos/construction/RPM-UNIT-003-badge.jpg`, [161, 332, 1290, 968], [340, 680, 1290], { onto: [0.991894, 0.127065, -0.127065, 0.991894, 110.2183, -95.7995], light: { even: [0.7, 0, 260], cloth: '#262628', under: 80, black: 6, curve: 1.02 } }],
    'near-flag': [UNIT(3), [585, 545, 340, 255], [340], { light: { ...FLAG, stops: -0.1 } }],

    // The collector: his hand and the oldest date found, turned so that it can be read, across the page and upright.
    'hand': ['photos/labels/RPM-UNIT-002.jpg', [0, 700, 2576, 1563], [1288, 2000, 2576], { onto: [-1, 0, 0, -1, 2576, 2263] }],
    'hand-near': ['photos/labels/RPM-UNIT-002.jpg', [1145, 1004, 1145, 1259], [640, 880, 1145], { onto: [-1, 0, 0, -1, 2576, 2263] }],      // About: closer, so that the label is in sight at once
    'hand-tall': ['photos/labels/RPM-UNIT-002.jpg', [976, 163, 1600, 2100], [640, 880, 1170], { onto: [-1, 0, 0, -1, 2576, 2263] }],
};
const RACK = path.join(ROOT, 'pictures', 'rack');
const YEARS = { 2007: ['BA2449-089'], 2009: ['BA4592-311'], 2015: ['BA5131-210'], 2017: ['BA6118-220', '#94694a'] };                 // whose cloth each year is cut from, and another color for its edge
const SHEET = [210, 320, 5.6];                                                // the sheet a bag hangs on, and how fine it is taken apart for scripts/hang.py

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
const LIT = fs.mkdtempSync(path.join(os.tmpdir(), 'lit-')); process.on('exit', () => fs.rmSync(LIT, { recursive: true, force: true }));      // the photographs in their new light, for as long as this runs
const server = http.createServer((req, res) => {
    const at = path.normalize(decodeURIComponent(req.url.split('?')[0])), file = at.startsWith('/lit/') ? path.join(LIT, path.basename(at)) : path.join(ROOT, at.replace(/\/$/, '/index.html'));
    if (!at.startsWith('/lit/') && !file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
// Puts photographs into their light, all at once, and says where each is now
const lit = list => {
    const jobs = new Map(); for (const [from, light] of list) { const key = JSON.stringify([from, light]); if (!jobs.has(key)) jobs.set(key, { from: path.join(ROOT, from), to: path.join(LIT, `${jobs.size}-${Date.now()}.png`), light }); }
    const file = path.join(LIT, 'jobs.json'); fs.writeFileSync(file, JSON.stringify([...jobs.values()])); const did = spawnSync('python3', [path.join(__dirname, 'light.py'), file], { stdio: 'inherit' }); if (did.status) throw new Error('scripts/light.py did not finish');
    return (from, light) => jobs.get(JSON.stringify([from, light])).to;
};
const save = (file, url) => { const data = Buffer.from(url.split(',')[1], 'base64'); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, data); process.stdout.write(`\r${path.relative(ROOT, file)} ${(data.length / 1024).toFixed(0)} KB                    `); return data.length; };

(async () => {
    await new Promise(ok => server.listen(0, '127.0.0.1', ok)); let bytes = 0;
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } }); await page.addInitScript(() => { window.drawAnyway = true; });
    page.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
    await page.goto(`http://127.0.0.1:${server.address().port}/about/`); await page.evaluate(() => RPM.fonts);
    await page.evaluate(() => { window.load = async src => { window.kept = window.kept || new Map(); if (!kept.has(src)) { const i = new Image(); i.src = `/${src}`; await i.decode(); kept.set(src, i); } return kept.get(src); }; });

    // What is there when the same thing is drawn on a white wall and on a black one: where the two agree there is a thing, where they differ only wall,
    // and whatever is missing from the white is shadow.
    await page.evaluate(() => { window.clear = (white, black, wall, none) => {
        const { width: w, height: h } = white, out = new ImageData(w, h);
        for (let i = 0; i < out.data.length; i += 4) {
            let gap = 0, all = 0; for (let c = 0; c < 3; c++) { gap += white.data[i + c] - black.data[i + c]; all += wall.data[i + c] - none.data[i + c]; }
            let a = Math.max(0, Math.min(1, 1 - gap / all)); if (a < 0.012) a = 0; if (a > 0.97) a = 1; else if (a < 0.6) a = Math.round(a * 32) / 32;      // a soft shadow needs no more steps than that, and the file is half the size
            for (let c = 0; c < 3; c++) out.data[i + c] = a ? Math.max(0, Math.min(255, (black.data[i + c] - none.data[i + c] * (1 - a)) / a)) : 0; out.data[i + 3] = a * 255;
        }
        const pen = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'); pen.putImageData(out, 0, 0); return pen.canvas;
    }; });

    if (wants('photos')) {
        const sizes = {}, now = lit(Object.values(PHOTOS).filter(([, , , more]) => more && more.light).map(([from, , , more]) => [from, more.light]));
        for (const [name, [from, box, widths, more = {}]] of Object.entries(PHOTOS)) {
            const made = []; let avif = !!more.avif;
            for (const width of [...new Set(widths.map(w => Math.min(w, more.native || box[2])))]) {
                const [url, png] = await page.evaluate(async ([from, [x, y, w, h], width, { onto, mask, avif }]) => {
                    // Drawn at the size of the photograph first, then brought down by halves: straight down, the weave of the cloth would shimmer.
                    let k = Math.max(1, width / w), c = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) }), pen = c.getContext('2d'); pen.imageSmoothingQuality = 'high';
                    const lay = m => { const [a, b, d, e, f, g] = m || [1, 0, 0, 1, 0, 0]; pen.setTransform(a * k, b * k, d * k, e * k, (f - x) * k, (g - y) * k); }, photo = await load(from);
                    lay(onto); pen.drawImage(photo, 0, 0);
                    if (mask) { const [file, m] = mask, o = onto || [1, 0, 0, 1, 0, 0], both = [o[0] * m[0] + o[2] * m[1], o[1] * m[0] + o[3] * m[1], o[0] * m[2] + o[2] * m[3], o[1] * m[2] + o[3] * m[3], o[0] * m[4] + o[2] * m[5] + o[4], o[1] * m[4] + o[3] * m[5] + o[5]]; pen.globalCompositeOperation = 'destination-in'; lay(both); pen.drawImage(await load(file), 0, 0); }
                    const high = Math.round(h * width / w);
                    while (c.width > width * 2) { const s = Object.assign(document.createElement('canvas'), { width: Math.ceil(c.width / 2), height: Math.ceil(c.height / 2) }), p = s.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(c, 0, 0, s.width, s.height); c = s; }
                    if (c.width !== width) { const s = Object.assign(document.createElement('canvas'), { width, height: high }), p = s.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(c, 0, 0, width, high); c = s; }
                    return [c.toDataURL('image/webp', width < 300 ? 0.9 : 0.8), avif && c.toDataURL('image/png')];
                }, [more.light ? `lit/${path.basename(now(from, more.light))}` : from, box, width, more]);
                bytes += save(path.join(OUT, `${name}-${width}.webp`), url); made.push(width);
                if (png && avif) {                                                 // a second copy that weighs less than half, for browsers that can read it
                    const whole = path.join(os.tmpdir(), `${name}-${width}-${process.pid}.png`), small = path.join(OUT, `${name}-${width}.avif`); fs.writeFileSync(whole, Buffer.from(png.split(',')[1], 'base64'));
                    const did = spawnSync('python3', [path.join(__dirname, 'avif.py'), whole, small], { encoding: 'utf8' }); fs.unlinkSync(whole); if (did.status) { avif = false; console.log(`\n${(did.stderr || 'no AVIF: needs python3').trim()}`); } else bytes += fs.statSync(small).size;
                }
            }
            sizes[name] = { from, box, widths: made, ...(avif && { avif }), ...(more.light && { light: more.light }) };
        }
        fs.writeFileSync(path.join(OUT, 'pictures.json'), `{\n${Object.entries(sizes).map(([n, s]) => `  ${JSON.stringify(n)}: ${JSON.stringify(s)}`).join(',\n')}\n}\n`);
        for (const f of fs.readdirSync(OUT)) if (/\.(webp|avif)$/.test(f) && !Object.entries(sizes).some(([n, s]) => s.widths.some(w => f === `${n}-${w}.webp` || s.avif && f === `${n}-${w}.avif`))) fs.unlinkSync(path.join(OUT, f));      // crops the table no longer has
    }

    if (wants('rail')) {
        // Every bag by itself, with nothing behind it. A drawn one is taken apart here: cloth/scene.js says of every point what lies there, how high it
        // stands and what color it has, and scripts/hang.py puts a lamp over it. It has more time for that than a page that has to move. A photographed
        // one is its cut-out. One that nobody has photographed is paper, with the lines of another bag of its model and its own code.
        const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'rail-')), all = await page.evaluate(async () => {
            let text = await (await fetch('/cloth/scene.js')).text(); const cut = (from, to) => { const a = text.indexOf(from), b = text.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`cloth/scene.js has changed: ${from}`); return [a, b]; };
            const [dye, shade] = cut('vec3 drawBag(vec2 p, vec2 q, Shape s, vec3 bounce)', '    // What stands in front throws its shade'), [main, end] = cut('void main() {\n    vec2 p = vec2(gl_FragCoord.x', '`;');
            text = `${text.slice(0, main)}${text.slice(dye, shade).replace('vec3 drawBag(vec2 p, vec2 q, Shape s, vec3 bounce)', 'vec3 dyeOf(vec2 p, vec2 q, Shape s)')}    return base; }
void main() {      // uWipe says what is asked for
    vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr, q = (p - uBag.xy) / uBag.z; Shape s = shapes(q); On f; float h = relief(q, s, f), t = clamp((h + 20.) / 60., 0., 1.) * 255.;
    vec3 inside = .5 + .05 * (uWipe < 3.5 ? vec3(0., s.panel, max(s.side, -9.)) : vec3(s.body, s.loop, max(s.tail, -9.)));
    colour = vec4(clamp(uWipe < 1.5 ? pow(max(dyeOf(p, q, s), 0.), vec3(1. / 2.2)) : uWipe < 2.5 ? vec3(floor(t) / 255., fract(t), float(f.what) * 16. / 255.) : uWipe < 3.5 ? vec3(.5 + max(max(s.body, s.side), max(s.loop, s.tail)) * uBag.z * uDpr * .5, inside.gb) : inside, 0., 1.), 1.);
}${text.slice(end)}`;
            const bulge = 'return -high * dot(r, r); }'; if (text.split(bulge).length !== 2) throw new Error('cloth/scene.js has changed: bulge'); text = text.replace(bulge, 'return 0.; }');      // hang.py fills the whole bag, not its front alone
            window.Bare = new Function(text.replace('window.Scene = ', 'return '))(); await document.fonts.load('450 40px "Chivo Mono"');
            const model = b => Object.keys(LOOK).find(c => c.startsWith(b.base || b.code.slice(0, 6)) && !LOOK[c].photo && !LOOK[c].shape);
            return BAGS.map(b => { const look = LOOK[b.code], like = look ? b.code : model(b); return look && look.photo ? { code: b.code, sort: 'photo', photo: look.photo, reach: look.reach } : { code: b.code, sort: look ? 'drawn' : 'paper', like, shape: LOOK[like].shape || '' }; });
        }), mine = all.filter(b => !only.length || only.includes(b.code)), taken = new Set();
        for (const b of mine) if (b.sort !== 'photo') {
            const { scale, urls, code } = await page.evaluate(async ([{ code, like, sort, shape }, [W, H, D], again]) => {
                const scale = Math.min((H - 34) / (({ duffle: 118, waist: 100 }[shape] || 144) * 1.06), W * 0.9 / ({ duffle: 126, waist: 86 }[shape] || 96)), urls = {};
                if (again) {
                    const scene = (window.bare = window.bare || Bare.make(document.createElement('canvas'), LOOK, { numbersKept: 1 })), maps = await scene.maps(like);
                    ['dye', 'high', 'cover', 'more'].forEach((what, i) => { scene.draw({ code: like, maps, width: W, height: H, dpr: D, paint: '#ffffff', lamp: { x: 0, y: 0, z: 100 }, glow: 100, wipe: i + 1, bag: { x: W / 2, y: 4, scale, angle: 0, tail: 0 } }); urls[what] = scene.canvas.toDataURL('image/png'); });
                }
                let text = null; if (sort === 'paper') {           // its code, up the left side of the front, where it still shows when the next one hangs over it
                    const c = Object.assign(document.createElement('canvas'), { width: W * D, height: H * D }), pen = c.getContext('2d'), u = scale * D; pen.fillStyle = '#000'; pen.fillRect(0, 0, c.width, c.height); pen.translate(c.width / 2 - 18.2 * u, 4 * D + 66 * u); pen.rotate(-Math.PI / 2); pen.font = `450 ${7.6 * u}px "Chivo Mono"`; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillStyle = '#fff'; pen.fillText(code.replace('-', ' '), 0, 0); text = c.toDataURL('image/png');
                }
                return { scale, urls, code: text };
            }, [b, SHEET, !taken.has(b.like)]);
            b.scale = scale; taken.add(b.like); const put = (name, url) => fs.writeFileSync(path.join(folder, name), Buffer.from(url.split(',')[1], 'base64'));
            for (const [what, url] of Object.entries(urls)) put(`${b.like}.${what}.png`, url); if (code) put(`${b.code}.text.png`, code); process.stdout.write(`\r${b.code} taken apart                    `);
        }
        const shot = mine.filter(b => b.sort === 'photo'), now = lit(shot.map(b => [b.photo.slice(1), LIGHT[b.photo.slice(1)] || {}])); for (const b of shot) b.photo = now(b.photo.slice(1), LIGHT[b.photo.slice(1)] || {});
        fs.writeFileSync(path.join(folder, 'bags.json'), JSON.stringify(mine)); console.log(); const did = spawnSync('python3', [path.join(__dirname, 'hang.py'), folder], { stdio: 'inherit' }); fs.rmSync(folder, { recursive: true, force: true }); if (did.status) throw new Error('scripts/hang.py did not finish');
        const there = new Set(all.map(b => b.code)); for (const at of [RAIL, RACK]) for (const f of fs.readdirSync(at)) if (/^[A-Z]{2}\d{4}-\d{3}[-.]/.test(f) && !there.has(f.slice(0, 10))) fs.unlinkSync(path.join(at, f));
    }

    // The order they hang in: by color, and at the end the ones that nobody has photographed
    if (wants('rack')) fs.writeFileSync(path.join(RACK, 'rack.json'), `${JSON.stringify({ codes: await page.evaluate(() => [...WALL, ...BAGS.filter(b => !LOOK[b.code]).map(b => b.code)]) })}\n`);

    if (wants('years')) {
        // The four years, each cut from the cloth of the bag that hangs over it, with nothing behind them
        for (const [year, [code, bind]] of Object.entries(YEARS)) { const [whole, half] = await page.evaluate(async ([year, code, bind]) => {
            const D = 2, W = 520, H = 250, scene = (window.weaver = window.weaver || Scene.make(document.createElement('canvas'), LOOK, { numbersKept: 4 })); if (bind) LOOK[code] = { ...LOOK[code], bind };
            const number = Scene.fit(year, W * 0.93, H * 0.86, 75), at = { x: (W - number.width) / 2, y: (H - number.height) / 2 - 4 }, light = { lamp: { x: W * 0.3, y: -H * 2, z: H * 5 }, glow: H * 8 }, maps = await scene.maps(code, true);
            const on = (paint, with_) => { scene.draw({ code, maps, width: W, height: H, dpr: D * 1.5, paint, ...light, ...(with_ && { number: scene.number(number), at }) }); const pen = Object.assign(document.createElement('canvas'), { width: W * D, height: H * D }).getContext('2d'); pen.imageSmoothingQuality = 'high'; pen.drawImage(scene.canvas, 0, 0, W * D, H * D); return pen.getImageData(0, 0, W * D, H * D); };
            const cut = clear(on('#ffffff', true), on('#000000', true), on('#ffffff', false), on('#000000', false)), small = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d'); small.imageSmoothingQuality = 'high'; small.drawImage(cut, 0, 0, W, H); return [cut.toDataURL('image/webp', 0.8), small.canvas.toDataURL('image/webp', 0.84)];
        }, [year, code, bind]); bytes += save(path.join(RACK, `year-${year}.webp`), whole) + save(path.join(RACK, `year-${year}-520.webp`), half); }
    }

    if (wants('share')) {
        // The top of the home page itself, 1200 by 630, with its headline and the name of the site and nothing to press
        const top = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' }); await top.goto(`http://127.0.0.1:${server.address().port}/`);
        await top.addStyleTag({ content: '.rail, .shade, .pull, .intro > * { display: none !important } .open { --h: 630px !important } .doors { --b: 96px !important } .intro { width: auto !important; top: 40px !important } .intro::before { content: "RPM Archive"; position: static; background: none; font-size: 40px; font-weight: 900; font-stretch: 75% }' });
        await top.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('.half img')) await i.decode(); });
        const shot = await top.screenshot({ type: 'jpeg', quality: 86, path: path.join(ROOT, 'photos', 'share-home.jpg') }); bytes += shot.length; await top.close();
        // And for /which/ the foot of a label, as large as it was photographed
        const foot = await browser.newPage({ viewport: { width: 1200, height: 630 } }); await foot.goto(`http://127.0.0.1:${server.address().port}/404.html`); await foot.setContent('<style>*{margin:0}body{overflow:hidden}img{display:block;margin:-1386px 0 0 -200px}</style><img src="/photos/labels/RPM-UNIT-006.jpg">'); await foot.evaluate(() => document.images[0].decode());
        const label = await foot.screenshot({ type: 'jpeg', quality: 84, path: path.join(ROOT, 'photos', 'share-which.jpg') }); bytes += label.length; await foot.close();
    }
    if (wants('icons')) {
        const svg = fs.readFileSync(path.join(ROOT, 'icon.svg'), 'utf8'), at = async size => { const p = await browser.newPage({ viewport: { width: size, height: size } }); await p.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`); const png = await p.screenshot({ type: 'png' }); await p.close(); return png; };
        const small = [[16, await at(16)], [32, await at(32)], [48, await at(48)]], head = Buffer.alloc(6 + 16 * small.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(small.length, 4); let from = head.length;
        small.forEach(([size, png], i) => { const e = 6 + 16 * i; head[e] = head[e + 1] = size; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(png.length, e + 8); head.writeUInt32LE(from, e + 12); from += png.length; });
        fs.writeFileSync(path.join(ROOT, 'favicon.ico'), Buffer.concat([head, ...small.map(s => s[1])])); fs.writeFileSync(path.join(ROOT, 'apple-touch-icon.png'), await at(180)); console.log('favicon.ico and apple-touch-icon.png');
    }
    if (bytes) console.log(`\n${(bytes / 1048576).toFixed(1)} MB.`); await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
