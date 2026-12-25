#!/usr/bin/env node
/* Cuts the pictures of the home page. Every one comes from a photograph in photos/, by the table below: which photograph, and
   which part of it. They are cropped and made smaller, nothing else. No color is touched and nothing is painted in.

     node scripts/home_pictures.js                 all of them (about a minute)
     node scripts/home_pictures.js photos          only the crops, into photos/home/
     node scripts/home_pictures.js rail            the band of every color and the bags that hang from it, into pictures/rail/
     node scripts/home_pictures.js rail BA5403-010 the band, and this bag alone
     node scripts/home_pictures.js share           what a link to the home page shows, photos/share-home.jpg: the top of the page as built

   Run scripts/build.py first when a bag is new, and again afterwards: it reads photos/home/pictures.json and
   pictures/rail/rail.json for the sizes and the order. Needs Playwright (npm i playwright), like scripts/draw.js. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'photos', 'home'), RAIL = path.join(ROOT, 'pictures', 'rail');
const args = process.argv.slice(2), only = args.filter(a => /^[A-Z]{2}\d{4}-\d{3}$/i.test(a)).map(a => a.toUpperCase()), jobs = args.filter(a => /^(photos|rail|share)$/.test(a)), wants = j => !jobs.length || jobs.includes(j);
const UNIT = n => `photos/construction/RPM-UNIT-00${n}-bag.jpg`, CUT = n => `photos/construction/${typeof n === 'number' ? `RPM-UNIT-00${n}` : n}-cutout.webp`, LABEL = n => `photos/web/RPM-UNIT-00${n}-label.jpg`;

/* name: [the photograph, [left, top, width, height] of the part in its own pixels, the widths to keep, what else]
   A width larger than the part itself is never made: nothing is blown up. */
const PHOTOS = {
    // The two bags of 2007, joined along the seam that runs down the middle of both. The tan one lies as it was photographed. The black
    // one is scaled and turned, not bent, until its rows of webbing meet the tan one's (`onto`, a matrix, into the pixels of the tan
    // photograph); the room behind it is cut away along the edge of its cut-out (`mask`, and where that lies in the photograph).
    'seam-tan': [UNIT(2), [360, 0, 1311, 1800], [655, 980, 1311]],
    'seam-black': [UNIT(1), [115, -10, 1230, 1750], [620, 930, 1396], { onto: [0.878416, 0.061521, -0.061521, 0.878416, 81.089, -196.1253], mask: [CUT(1), [1.5654, -0.115, 0.115, 1.5654, 61.5259, 212.5401]], native: 1396 }],

    // What changed: the upper board strap of each front, all to one scale, and the four bags whole.
    'strap-2007': [CUT(4), [146, 218, 474, 395], [360, 474]],
    'strap-2009': [CUT('green-camo'), [165, 300, 450, 375], [360, 450]],
    'strap-2015': [CUT('spotted-camo'), [157, 272, 516, 430], [360, 516]],
    'strap-2017': [CUT('desert-camo'), [172, 346, 530, 442], [360, 530]],
    'front-2007': [CUT(4), [0, 0, 873, 1500], [380, 700]],
    'front-2009': [CUT('green-camo'), [0, 0, 873, 1500], [380, 700]],
    'front-2015': [CUT('spotted-camo'), [0, 0, 873, 1500], [380, 700]],
    'front-2017': [CUT('desert-camo'), [0, 0, 873, 1500], [380, 700]],

    // The collection.
    'japan': [UNIT(3), [0, 0, 1300, 1950], [560, 900, 1300]],
    'green': [CUT(5), [0, 0, 873, 1230], [480, 873]],
    'navy': [CUT(6), [0, 0, 873, 1400], [480, 873]],
    'cement': [UNIT(4), [60, 852, 1230, 830], [640, 900, 1230]],

    // The details, in bands: the hardware, the base four ways, the webbing, and the marks.
    'front-black': [UNIT(1), [560, 640, 760, 632], [480, 760]],
    'buckle-tan': [UNIT(2), [452, 440, 424, 520], [424]],
    'zip-pull': [UNIT(4), [92, 884, 330, 424], [330]],
    'base-black': [UNIT(1), [846, 1694, 348, 285], [348]],
    'base-tan': [UNIT(2), [566, 1392, 403, 330], [403]],
    'base-grey': [UNIT(4), [486, 1330, 420, 344], [420]],
    'base-plain': [UNIT(3), [238, 1560, 430, 352], [430]],
    'japan-band': [UNIT(3), [196, 520, 890, 440], [480, 890]],
    'webbing-green': [UNIT(5), [330, 660, 600, 430], [420, 600]],
    'mark-tan': [UNIT(2), [900, 325, 140, 100], [140]],
    'mark-black': [UNIT(1), [960, 531, 168, 120], [168]],
    'mark-cement': [UNIT(4), [715, 285, 140, 100], [140]],
    'mark-navy': [CUT(6), [421, 180, 102, 73], [102]],
    'mark-spotted': [CUT('spotted-camo'), [462, 338, 126, 90], [126]],
    'mark-green': [UNIT(5), [716, 537, 146, 104], [146]],
    'mark-desert': [CUT('desert-camo'), [503, 397, 134, 96], [134]],
    'mark-japan': [UNIT(3), [520, 1290, 280, 200], [280]],

    // From the archives: the labels sewn inside.
    'label-2008': ['photos/web/RPM-UNIT-004-label-whole.jpg', [0, 0, 1182, 1100], [560, 1182]],
    'label-002': [LABEL(2), [0, 0, 530, 478], [320, 530]],
    'label-001': [LABEL(1), [0, 0, 530, 478], [320, 530]],
    'label-006': [LABEL(6), [0, 0, 700, 631], [320, 530, 700]],
    'label-005': [LABEL(5), [0, 0, 530, 478], [320, 530]],
    'label-007': [LABEL(7), [0, 0, 530, 478], [320, 530]],
    'label-003': [LABEL(3), [0, 0, 1060, 956], [320, 530, 1060]],
};
const SHEET = [420, 640], STRIP = [40, 520];                                  // a bag on the rail; one color of the band

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json' };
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

    if (wants('photos')) {
        const sizes = {};
        for (const [name, [from, box, widths, more = {}]] of Object.entries(PHOTOS)) {
            const made = [];
            for (const width of [...new Set(widths.map(w => Math.min(w, more.native || box[2])))]) {
                const url = await page.evaluate(async ([from, [x, y, w, h], width, { onto, mask }]) => {
                    // Drawn at the size of the photograph first, then brought down by halves: straight down, the weave of the cloth would shimmer.
                    let k = Math.max(1, width / w), c = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) }), pen = c.getContext('2d'); pen.imageSmoothingQuality = 'high';
                    const lay = m => { const [a, b, d, e, f, g] = m || [1, 0, 0, 1, 0, 0]; pen.setTransform(a * k, b * k, d * k, e * k, (f - x) * k, (g - y) * k); }, photo = await load(from);
                    lay(onto); pen.drawImage(photo, 0, 0);
                    if (mask) { const [file, m] = mask, o = onto || [1, 0, 0, 1, 0, 0], both = [o[0] * m[0] + o[2] * m[1], o[1] * m[0] + o[3] * m[1], o[0] * m[2] + o[2] * m[3], o[1] * m[2] + o[3] * m[3], o[0] * m[4] + o[2] * m[5] + o[4], o[1] * m[4] + o[3] * m[5] + o[5]]; pen.globalCompositeOperation = 'destination-in'; lay(both); pen.drawImage(await load(file), 0, 0); }
                    const high = Math.round(h * width / w);
                    while (c.width > width * 2) { const s = Object.assign(document.createElement('canvas'), { width: Math.ceil(c.width / 2), height: Math.ceil(c.height / 2) }), p = s.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(c, 0, 0, s.width, s.height); c = s; }
                    if (c.width !== width) { const s = Object.assign(document.createElement('canvas'), { width, height: high }), p = s.getContext('2d'); p.imageSmoothingQuality = 'high'; p.drawImage(c, 0, 0, width, high); c = s; }
                    return c.toDataURL('image/webp', width < 300 ? 0.9 : 0.8);
                }, [from, box, width, more]);
                bytes += save(path.join(OUT, `${name}-${width}.webp`), url); made.push(width);
            }
            sizes[name] = { from, box, widths: made };
        }
        fs.writeFileSync(path.join(OUT, 'pictures.json'), `{\n${Object.entries(sizes).map(([n, s]) => `  ${JSON.stringify(n)}: ${JSON.stringify(s)}`).join(',\n')}\n}\n`);
        for (const f of fs.readdirSync(OUT)) if (f.endsWith('.webp') && !Object.entries(sizes).some(([n, s]) => s.widths.some(w => f === `${n}-${w}.webp`))) fs.unlinkSync(path.join(OUT, f));      // crops the table no longer has
    }

    if (wants('rail')) {
        // Every color side by side, seven straps deep, in the order of the wall: drawn from the colors in cloth/look.js by the same scene as the bags.
        const codes = await page.evaluate(() => WALL), [w, h] = STRIP;
        bytes += save(path.join(RAIL, 'band.webp'), await page.evaluate(async ([codes, w, h]) => {
            const D = 2, scene = (window.weaver = window.weaver || Scene.make(document.createElement('canvas'), LOOK, { numbersKept: 4 })), out = Object.assign(document.createElement('canvas'), { width: codes.length * w, height: h }), pen = out.getContext('2d'); pen.imageSmoothingQuality = 'high';
            for (const [i, code] of codes.entries()) {
                // twice as wide as its place, so that no strip falls on a seam between two stitches; the lamp hangs in the middle of each, so that all are equally light
                scene.draw({ code, maps: await scene.maps(code, true), width: w * 2, height: h, dpr: D, paint: '#2a2831', lamp: { x: w * 0.7, y: h * 0.2, z: h * 0.62 }, glow: h * 1.15, fine: 4, number: scene.cloth(w * 2, h), at: { x: 0, y: 0 } });
                pen.drawImage(scene.canvas, w * 0.5 * D, 0, w * D, h * D, i * w, 0, w, h);
            }
            return out.toDataURL('image/webp', 0.82);
        }, [codes, w, h]));
        fs.writeFileSync(path.join(RAIL, 'rail.json'), `${JSON.stringify({ strip: STRIP, sheet: SHEET, codes })}\n`);
        // And every bag by itself, with its own shadow and nothing behind it. A photographed bag hangs there as it was photographed: the lamp of the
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
            const white = on('#ffffff', true), black = on('#000000', true), wall = on('#ffffff', false), none = on('#000000', false), out = new ImageData(w, h);
            for (let i = 0; i < out.data.length; i += 4) {
                let gap = 0, all = 0; for (let c = 0; c < 3; c++) { gap += white.data[i + c] - black.data[i + c]; all += wall.data[i + c] - none.data[i + c]; }
                let a = Math.max(0, Math.min(1, 1 - gap / all)); if (a < 0.012) a = 0; if (a > 0.97) a = 1; else if (a < 0.6) a = Math.round(a * 32) / 32;      // a soft shadow needs no more steps than that, and the file is half the size
                for (let c = 0; c < 3; c++) out.data[i + c] = a ? Math.max(0, Math.min(255, (black.data[i + c] - none.data[i + c] * (1 - a)) / a)) : 0; out.data[i + 3] = a * 255;
            }
            const pen = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'); pen.putImageData(out, 0, 0); return pen.canvas.toDataURL('image/webp', 0.72);
        }, [code, SHEET]));
        for (const f of fs.readdirSync(RAIL)) if (/^[A-Z]{2}\d{4}-\d{3}\.webp$/.test(f) && !codes.includes(f.slice(0, 10))) fs.unlinkSync(path.join(RAIL, f));
    }

    if (wants('share')) {
        // The top of the home page itself, 1200 by 630, with its headline and its name and nothing to press
        const top = await browser.newPage({ viewport: { width: 1200, height: 630 } }); await top.goto(`http://127.0.0.1:${server.address().port}/`);
        await top.addStyleTag({ content: '.rail, .shade, .seam, .who, .lede p { display: none !important } .open { height: 630px !important } .lede { padding-top: 66px } .open::after { content: "RPM Archive"; position: absolute; left: var(--gutter); bottom: 52px; font-size: 38px; font-weight: 900; font-stretch: 75% }' });
        await top.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('.sheet img')) await i.decode(); });
        const shot = await top.screenshot({ type: 'jpeg', quality: 86, path: path.join(ROOT, 'photos', 'share-home.jpg') }); bytes += shot.length; await top.close();
    }
    console.log(`\n${(bytes / 1048576).toFixed(1)} MB.`); await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
