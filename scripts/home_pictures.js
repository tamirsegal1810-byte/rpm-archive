#!/usr/bin/env node
/* Cuts the pictures of the home page. Every one comes from a photograph in photos/, by the table below: which photograph, and
   which part of it. They are cropped and made smaller, nothing else. No color is touched and nothing is painted in.

     node scripts/home_pictures.js                 all of them (about a minute)
     node scripts/home_pictures.js photos          only the crops, into photos/home/
     node scripts/home_pictures.js rail            every bag by itself, with nothing behind it, into pictures/rail/
     node scripts/home_pictures.js rail BA5403-010 this bag alone
     node scripts/home_pictures.js rack            the rails packed with every bag, into pictures/rack/ (after rail)
     node scripts/home_pictures.js years           the four years cut from cloth
     node scripts/home_pictures.js share           what a link to the home page shows, photos/share-home.jpg: the top of the page as built, and one to /which/, photos/share-which.jpg
     node scripts/home_pictures.js icons           favicon.ico and apple-touch-icon.png, for browsers and phones that cannot read icon.svg

   Run scripts/build.py first when a bag is new, then this with rail and rack, and build.py again: it reads photos/home/pictures.json and
   pictures/rack/rack.json for the sizes and the order. Needs Playwright (npm i playwright), like scripts/draw.js. */
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'photos', 'home'), RAIL = path.join(ROOT, 'pictures', 'rail');
const args = process.argv.slice(2), only = args.filter(a => /^[A-Z]{2}\d{4}-\d{3}$/i.test(a)).map(a => a.toUpperCase()), jobs = args.filter(a => /^(photos|rail|rack|years|share|icons)$/.test(a)), wants = j => !jobs.length || jobs.includes(j);
const UNIT = n => `photos/construction/RPM-UNIT-00${n}-bag.jpg`, CUT = n => `photos/construction/${typeof n === 'number' ? `RPM-UNIT-00${n}` : n}-cutout.webp`, LABEL = n => `photos/web/RPM-UNIT-00${n}-label.jpg`;

/* name: [the photograph, [left, top, width, height] of the part in its own pixels, the widths to keep, what else]
   A width larger than the part itself is never made: nothing is blown up. */
const PHOTOS = {
    // The cover: the left half of a black bag of 2007 and the right half of a tan one, upright and level. scripts/cover.py makes both from the photographs.
    'cover-black': ['photos/cover/black.webp', [0, 0, 752, 2545], [440, 752], { avif: true }],
    'cover-tan': ['photos/cover/tan.webp', [0, 0, 602, 2240], [400, 602], { avif: true }],

    // The black one whole, as it was photographed: scaled and turned until it stands upright, not bent, and the room behind it cut away along
    // the edge of its cut-out (`onto` and `mask`: a matrix for the photograph, and where its cut-out lies in it).
    'whole-black': [UNIT(1), [115, -10, 1230, 1750], [620, 930, 1396], { onto: [0.878416, 0.061521, -0.061521, 0.878416, 81.089, -196.1253], mask: [CUT(1), [1.5654, -0.115, 0.115, 1.5654, 61.5259, 212.5401]], native: 1396, avif: true }],

    // Built to carry a board: the navy bag of 2014, whose two board straps are light blue.
    'board': [CUT(6), [0, 0, 873, 1400], [480, 873]],

    // What changed: the upper board strap of each front, all to one scale, and the four bags whole.
    'strap-2007': [CUT(4), [146, 218, 474, 395], [360, 474]],
    'strap-2009': [CUT('green-camo'), [165, 300, 450, 375], [360, 450]],
    'strap-2015': [CUT('spotted-camo'), [157, 272, 516, 430], [360, 516]],
    'strap-2017': [CUT('desert-camo'), [172, 346, 530, 442], [360, 530]],
    'front-2007': [CUT(4), [0, 0, 873, 1500], [400, 640, 873]],
    'front-2009': [CUT('green-camo'), [0, 0, 873, 1500], [400, 640, 873]],
    'front-2015': [CUT('spotted-camo'), [0, 0, 873, 1500], [400, 640, 873]],
    'front-2017': [CUT('desert-camo'), [0, 0, 873, 1500], [400, 640, 873]],

    // Look again: one black bag of June 2007, close up, at the full size of its photograph. And the back of another, turned so that it can be read.
    'near-mark': [UNIT(1), [900, 455, 360, 270], [360]],
    'near-print': [UNIT(1), [1060, 700, 360, 270], [360]],
    'near-buckle': [UNIT(1), [540, 960, 360, 270], [360]],
    'near-hook': [UNIT(1), [300, 1060, 360, 270], [360]],
    'near-pull': [UNIT(1), [1270, 1270, 360, 270], [360]],
    'near-base': [UNIT(1), [860, 1770, 360, 270], [360]],
    'back': [`photos/construction/RPM-UNIT-005-back.jpg`, [238, 440, 1022, 452], [640, 1022], { onto: [0, -1, 1, 0, 0, 1362] }],

    // How eight of them are marked, in the order of their dates. All to one shape, none blown up.
    'mark-tan': [UNIT(2), [900, 325, 140, 100], [140]],
    'mark-black': [UNIT(1), [960, 531, 168, 120], [168]],
    'mark-cement': [UNIT(4), [715, 285, 140, 100], [140]],
    'mark-navy': [CUT(6), [421, 180, 102, 73], [102]],
    'mark-green': [UNIT(5), [716, 537, 146, 104], [146]],
    'mark-japan': [UNIT(3), [520, 1290, 280, 200], [280]],
    'mark-spotted': [CUT('spotted-camo'), [462, 338, 126, 90], [126]],
    'mark-desert': [CUT('desert-camo'), [503, 397, 134, 96], [134]],

    // Look inside: three linings, and the label sewn to each.
    'lining-tan': ['photos/labels/RPM-UNIT-002-composition.jpg', [470, 0, 1697, 2263], [640, 880, 1130]],
    'lining-navy': ['photos/labels/RPM-UNIT-006.jpg', [0, 0, 1512, 2016], [640, 880, 1130]],
    'label-navy': ['photos/labels/RPM-UNIT-006.jpg', [330, 1096, 920, 920], [460, 920]],      // its foot, with the two lines that say which bag it is, for pages/which.html
    'lining-japan': ['photos/labels/RPM-UNIT-003-composition.jpg', [330, 0, 1697, 2263], [640, 880, 1130]],

    // On paper: the two bags of the catalog, as they look now.
    'page-wide': [UNIT(1), [380, 470, 1190, 700], [480, 820, 1190]],
    'page-black': [CUT(1), [60, -30, 860, 796], [320, 640]],
    'page-tan': [CUT(2), [25, -30, 860, 796], [320, 640]],

    // Who was this one made for? The whole bag, and two things on it close up. The badge is turned until it lies level.
    'japan': [CUT(3), [0, 0, 873, 1500], [436, 640, 873]],
    'near-badge': [`photos/construction/RPM-UNIT-003-badge.jpg`, [161, 332, 1290, 968], [340, 680, 1290], { onto: [0.991894, 0.127065, -0.127065, 0.991894, 110.2183, -95.7995] }],
    'near-flag': [UNIT(3), [585, 545, 340, 255], [340]],

    // The collector: his hand and the oldest date found, turned so that it can be read, across the page and upright.
    'hand': ['photos/labels/RPM-UNIT-002.jpg', [0, 700, 2576, 1563], [1288, 2000, 2576], { onto: [-1, 0, 0, -1, 2576, 2263] }],
    'hand-tall': ['photos/labels/RPM-UNIT-002.jpg', [976, 163, 1600, 2100], [640, 880, 1170], { onto: [-1, 0, 0, -1, 2576, 2263] }],
};
const RACK = path.join(ROOT, 'pictures', 'rack'), WALL = '#e9e6e0';
const OUTLINE = 'M38.4 88C38 80 37.600 77 36.800 74 34 58 30.500 43 27.600 34 25 25.500 18 21 11.200 21V15a11.200 14.600 0 0 0-22.400 0v6C-18 21-25 25.500-27.600 34-30.500 43-34 58-36.800 74-37.600 77-38 80-38.400 88H-40.900a6 6 0 0 0-6 6v30.400a8 8 0 0 0 8 8H-35.500c2 5 6 8 11 8h49c5 0 9-3 11-8H38.900a8 8 0 0 0 8-8V94a6 6 0 0 0-6-6z';
const YEARS = { 2007: ['BA2449-089'], 2009: ['BA4592-311'], 2015: ['BA5131-210'], 2017: ['BA6118-220', '#94694a'] };                 // whose cloth each year is cut from, and another color for its edge
const SHEET = [420, 640];                                                     // a bag on the rack

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((req, res) => {
    const file = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/\/$/, '/index.html'));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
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
        const sizes = {};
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
                }, [from, box, width, more]);
                bytes += save(path.join(OUT, `${name}-${width}.webp`), url); made.push(width);
                if (png && avif) {                                                 // a second copy that weighs less than half, for browsers that can read it
                    const whole = path.join(os.tmpdir(), `${name}-${width}-${process.pid}.png`), small = path.join(OUT, `${name}-${width}.avif`); fs.writeFileSync(whole, Buffer.from(png.split(',')[1], 'base64'));
                    const did = spawnSync('python3', [path.join(__dirname, 'avif.py'), whole, small], { encoding: 'utf8' }); fs.unlinkSync(whole); if (did.status) { avif = false; console.log(`\n${(did.stderr || 'no AVIF: needs python3').trim()}`); } else bytes += fs.statSync(small).size;
                }
            }
            sizes[name] = { from, box, widths: made, ...(avif && { avif }) };
        }
        fs.writeFileSync(path.join(OUT, 'pictures.json'), `{\n${Object.entries(sizes).map(([n, s]) => `  ${JSON.stringify(n)}: ${JSON.stringify(s)}`).join(',\n')}\n}\n`);
        for (const f of fs.readdirSync(OUT)) if (/\.(webp|avif)$/.test(f) && !Object.entries(sizes).some(([n, s]) => s.widths.some(w => f === `${n}-${w}.webp` || s.avif && f === `${n}-${w}.avif`))) fs.unlinkSync(path.join(OUT, f));      // crops the table no longer has
    }

    if (wants('rail')) {
        const codes = await page.evaluate(() => WALL);
        // Every bag by itself, with its own shadow and nothing behind it. A photographed bag hangs there as it was photographed: the lamp of the
        // scene would turn black nylon grey, so only a shadow is laid behind it. A drawn one comes from the scene, which cannot draw nothing, so each is drawn on a white wall and
        // on a black one: where the two agree there is a bag, where they differ there is only wall, and whatever is missing from the white is shadow.
        for (const code of codes) if (!only.length || only.includes(code)) bytes += save(path.join(RAIL, `${code}.webp`), await page.evaluate(async ([code, [w, h]]) => {
            const D = 2, W = w / 2, H = h / 2, look = LOOK[code];
            if (look.photo) {
                const bag = await load(look.photo.slice(1)), pen = Object.assign(document.createElement('canvas'), { width: bag.naturalWidth, height: bag.naturalHeight }).getContext('2d'); pen.drawImage(bag, 0, 0);
                const seen = pen.getImageData(0, 0, bag.naturalWidth, bag.naturalHeight).data; let low = bag.naturalHeight; while (low > 1 && !seen.subarray((low - 1) * bag.naturalWidth * 4, low * bag.naturalWidth * 4).some((v, i) => i % 4 === 3 && v > 40)) low--;
                const k = Math.min(w * 0.9 / bag.naturalWidth, (h - 44) / low), out = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'); out.imageSmoothingQuality = 'high';
                for (const [color, blur, x, y] of [['#0000003d', 34, 9, 20], ['#0000004d', 9, 3, 6]]) { Object.assign(out, { shadowColor: color, shadowBlur: blur, shadowOffsetX: x, shadowOffsetY: y }); out.drawImage(pen.canvas, (w - bag.naturalWidth * k) / 2, 6, bag.naturalWidth * k, bag.naturalHeight * k); }
                return out.canvas.toDataURL('image/webp', 0.8);
            }
            const scene = (window.weaver = window.weaver || Scene.make(document.createElement('canvas'), LOOK, { numbersKept: 4 })), light = { lamp: { x: W * 0.5 - H * 1.9, y: -H * 7, z: H * 12 }, glow: H * 17.5 };
            const scale = Math.min((H - 34) / (({ duffle: 118, waist: 100 }[look.shape] || 144) * 1.06), W * 0.9 / ({ duffle: 126, waist: 86 }[look.shape] || 96));
            const maps = await scene.maps(code), bare = await scene.maps(code, true), hangs = { bag: { x: W / 2, y: 4, scale, angle: 0, tail: 0 } };
            const on = (paint, with_) => { scene.draw({ code, maps: with_ ? maps : bare, width: W, height: H, dpr: D * 2, paint, ...light, fine: 4, ...(with_ && hangs) }); const pen = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'); pen.imageSmoothingQuality = 'high'; pen.drawImage(scene.canvas, 0, 0, w, h); return pen.getImageData(0, 0, w, h); };
            const pen = { canvas: clear(on('#ffffff', true), on('#000000', true), on('#ffffff', false), on('#000000', false)) }; return pen.canvas.toDataURL('image/webp', 0.72);
        }, [code, SHEET]));
        for (const f of fs.readdirSync(RAIL)) if (/^[A-Z]{2}\d{4}-\d{3}\.webp$/.test(f) && !codes.includes(f.slice(0, 10))) fs.unlinkSync(path.join(RAIL, f));
    }

    if (wants('rack')) {
        // Every bag there is on a few rails, side by side like coats: three rails on a wide screen, five on a phone. Packed into one picture to a
        // rail, because so little of each is seen. One that nobody has photographed hangs there as an outline.
        const codes = await page.evaluate(() => [...WALL, ...BAGS.filter(b => !LOOK[b.code]).map(b => b.code)]);
        for (const [name, rows, width, share] of [['wide-2880', 3, 2880, 0.126], ['wide-1440', 3, 1440, 0.126], ['mid-1640', 4, 1640, 0.172], ['tall-1170', 5, 1170, 0.27], ['tall-780', 5, 780, 0.27]]) for (let r = 0; r < rows; r++) bytes += save(path.join(RACK, `${name}-${r + 1}.webp`), await page.evaluate(async ([codes, rows, r, width, share, OUTLINE, wall]) => {
            const per = Math.ceil(codes.length / rows), mine = codes.slice(r * per, r * per + per), w = width * share, h = w * 640 / 420, step = (width - w * 0.62) / (per - 1), pen = Object.assign(document.createElement('canvas'), { width, height: Math.round(h * 1.01) }).getContext('2d'); pen.imageSmoothingQuality = 'high'; pen.fillStyle = wall; pen.fillRect(0, 0, width, pen.canvas.height); pen.fillStyle = '#1b1b1a'; pen.fillRect(0, h * 0.022, width, h * 0.034);      // the rail runs through the handles
            for (const [i, code] of mine.entries()) {
                const x = step * i - w * 0.19; if (LOOK[code]) { pen.drawImage(await load(`pictures/rail/${code}.webp`), x, 0, w, h); continue; }
                const k = w / 108, line = new Path2D(); line.addPath(new Path2D(OUTLINE), new DOMMatrix([k, 0, 0, k, x + w / 2, 0])); pen.fillStyle = wall; pen.fill(line); pen.strokeStyle = '#1b1b1a'; pen.lineWidth = Math.max(1, width / 1700); pen.setLineDash([width / 520, width / 700]); pen.stroke(line); pen.setLineDash([]);
            }
            return pen.canvas.toDataURL('image/webp', 0.8);
        }, [codes, rows, r, width, share, OUTLINE, WALL]));
        fs.writeFileSync(path.join(RACK, 'rack.json'), `${JSON.stringify({ codes })}\n`);
    }

    if (wants('years')) {
        // The four years, each cut from the cloth of the bag that hangs over it, with nothing behind them
        for (const [year, [code, bind]] of Object.entries(YEARS)) bytes += save(path.join(RACK, `year-${year}.webp`), await page.evaluate(async ([year, code, bind]) => {
            const D = 2, W = 520, H = 250, scene = (window.weaver = window.weaver || Scene.make(document.createElement('canvas'), LOOK, { numbersKept: 4 })); if (bind) LOOK[code] = { ...LOOK[code], bind };
            const number = Scene.fit(year, W * 0.93, H * 0.86, 75), at = { x: (W - number.width) / 2, y: (H - number.height) / 2 - 4 }, light = { lamp: { x: W * 0.3, y: -H * 2, z: H * 5 }, glow: H * 8 }, maps = await scene.maps(code, true);
            const on = (paint, with_) => { scene.draw({ code, maps, width: W, height: H, dpr: D * 1.5, paint, ...light, ...(with_ && { number: scene.number(number), at }) }); const pen = Object.assign(document.createElement('canvas'), { width: W * D, height: H * D }).getContext('2d'); pen.imageSmoothingQuality = 'high'; pen.drawImage(scene.canvas, 0, 0, W * D, H * D); return pen.getImageData(0, 0, W * D, H * D); };
            return clear(on('#ffffff', true), on('#000000', true), on('#ffffff', false), on('#000000', false)).toDataURL('image/webp', 0.8);
        }, [year, code, bind]));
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
    console.log(`\n${(bytes / 1048576).toFixed(1)} MB.`); await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
