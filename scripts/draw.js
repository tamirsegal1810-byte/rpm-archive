#!/usr/bin/env node
/* Keeps a still picture of every bag in pictures/: what a wall of bags shows until a mouse comes near one, what a browser
   without WebGL shows, and what a shared link shows.

     node scripts/draw.js                          draws all of them again (about half a minute)
     node scripts/draw.js BA5403-010 BA6118-220    only these
     node scripts/draw.js home                     only the four fronts on the home page, and the picture a link to it shows
     node scripts/draw.js essay                    only the tan bag beside the essay

   Run scripts/build.py first: the pictures are drawn by the site itself, in a browser. Needs Playwright (npm i playwright). */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'pictures'), only = process.argv.slice(2).map(s => s.toUpperCase());
const TILE = [720, 1052], SHARE = [1200, 630];
// The home page: four bags in the archive's hands, one for each front, each hanging over the year its front first turns up.
// [whose cloth the year is cut from, the cut-out, how far down the bag goes in it, the cut-out being 150 tall, how far its middle lies left of the hook, its size beside the others, another color for the edge of the year]
const WIDTHS = [600, 720, 1080], WALL = '#e7e7e5', FRONTS = { 2007: ['BA2449-089', 'RPM-UNIT-004', 105.3, 2.9, 1], 2009: ['BA4592-311', 'green-camo', 110.9, 0.4, 1], 2015: ['BA5131-210', 'spotted-camo', 115.6, 1, 1], 2017: ['BA6118-220', 'desert-camo', 106, -1.5, 0.97, '#94694a'] };
// Beside the essay: the oldest bag, hung the same way over its year.
const ZERO = ['BA2037-330', 'RPM-UNIT-002', 112, 0, 1];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
    const file = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split('?')[0])).replace(/\/$/, '/index.html'));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});

(async () => {
    await new Promise(ok => server.listen(0, '127.0.0.1', ok)); fs.mkdirSync(path.join(OUT, 'share'), { recursive: true });
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: SHARE[0], height: TILE[1] } }); await page.addInitScript(() => { window.drawAnyway = true; });
    page.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
    await page.goto(`http://127.0.0.1:${server.address().port}/about/`); await page.evaluate(() => RPM.fonts);

    // Every picture says what it is, in the picture itself: a small white label, as on the page (.how in site.css): at the upper right of a tile,
    // and at the upper left of a wide picture, where the bag hangs on the right.
    // A file can travel without its page; a drawing should not pass for a photograph when it does.
    await page.evaluate(() => { window.stick = (canvas, word, wide) => {
        const pen = canvas.getContext('2d'), w = canvas.width, em = w * (wide ? 0.0225 : 0.041), top = wide ? w * 0.026 : w * 0.0455; pen.save(); pen.font = `650 ${em}px Archivo`; pen.textBaseline = 'middle';
        const box = [wide ? 0 : w - pen.measureText(word).width - 1.7 * em, top, pen.measureText(word).width + 1.7 * em, 2.1 * em];
        pen.shadowColor = '#0005'; pen.shadowBlur = 0.4 * em; pen.shadowOffsetY = 0.12 * em; pen.fillStyle = '#f6f4ee'; pen.fillRect(...box); pen.shadowColor = 'transparent';
        pen.strokeStyle = '#0004'; pen.lineWidth = 0.14 * em; pen.setLineDash([0.28 * em, 0.2 * em]); pen.beginPath(); const seam = wide ? box[2] - 0.41 * em : box[0] + 0.41 * em; pen.moveTo(seam, top + 0.3 * em); pen.lineTo(seam, top + 1.8 * em); pen.stroke();
        pen.fillStyle = '#000'; pen.fillText(word, box[0] + (wide ? 0.75 : 0.95) * em, top + 1.08 * em); pen.restore();
    }; });
    // A bag with a look is drawn by the scene; one without gets its outline in chalk on dark nylon.
    const lit = ([code, [w, h], wide, type]) => page.evaluate(async ([code, w, h, wide, type]) => {
        const D = 2, FINE = 2, bag = RPM.bagOf.get(code), plan = (wide ? RPM.widePlan : RPM.tilePlan)(bag, w / D, h / D);
        const scene = (window.press = window.press || Scene.make(document.createElement('canvas'), LOOK, { numbersKept: 4 })), maps = await scene.maps(code);
        scene.draw({ code, maps, width: w / D, height: h / D, dpr: D * FINE, paint: bag.look.paint, lamp: plan.lamp, glow: plan.glow, number: scene.number(plan.number), at: plan.at, fine: 4, peg: !bag.look.photo, bag: { ...plan.bag, angle: ((parseInt(bag.no, 10) * 7) % 5 - 2) * 0.008, tail: 0 } });
        const small = Object.assign(document.createElement('canvas'), { width: w, height: h }), pen = small.getContext('2d'); pen.imageSmoothingQuality = 'high'; pen.drawImage(scene.canvas, 0, 0, w, h);      // drawn twice as fine, then shrunk
        stick(small, bag.look.photo ? 'Photograph' : 'Drawing', wide);
        return small.toDataURL(type, type === 'image/jpeg' ? 0.82 : 0.78);
    }, [code, w, h, wide, type]);
    const outline = async ([code, [w, h], wide, type]) => {
        await page.evaluate(([code, w, h, wide]) => {
            document.body.className = 'blank'; document.body.style.cssText = `width:${w}px;height:${h}px;overflow:hidden;position:relative`;
            const bag = RPM.bagOf.get(code); document.body.innerHTML = RPM.chalk(bag, (wide ? RPM.widePlan : RPM.tilePlan)(bag, w, h)); document.querySelector('svg').style.cssText = `position:absolute;inset:0;width:${w}px;height:${h}px`;
        }, [code, w, h, wide]);
        const shot = await page.screenshot({ clip: { x: 0, y: 0, width: w, height: h } });
        return page.evaluate(async ([png, type, wide]) => { const i = new Image(); i.src = `data:image/png;base64,${png}`; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }); c.getContext('2d').drawImage(i, 0, 0); stick(c, 'Outline', wide); return c.toDataURL(type, 0.8); }, [shot.toString('base64'), type, wide]);
    };

    // Bag, year and shadows on bare flat paint, without the grain of the wall, so that the four stand on one wall of the page without a seam.
    const front = ([year, [code, photo, foot, middle, size, bind], w, WALL]) => page.evaluate(async ([year, code, photo, foot, middle, size, bind, w, WALL]) => {
        const W = 360, H = 476, D = w / W, FINE = 2, h = Math.round(H * D), scene = (window.walls = window.walls || Scene.make(document.createElement('canvas'), LOOK, { numbersKept: 4 })); LOOK[code] = { ...LOOK[code], photo: `/photos/construction/${photo}-cutout.webp`, ...(bind && { bind }) };
        // The year is as wide as 0.87 of the picture, its binding included. Browsers round what they measure of a letter, so the letters are drawn and looked at.
        const S = 400, ink = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); ink.canvas.width = S * 4; ink.canvas.height = S * 1.4; ink.font = `900 condensed ${S}px Archivo`; ink.letterSpacing = `${S * 0.015}px`; ink.fillText(year, 60, S * 1.1);
        const bits = ink.getImageData(0, 0, S * 4, S * 1.4), cols = [], rows = []; for (let y = 0, k = 3; y < bits.height; y++) for (let x = 0; x < bits.width; x++, k += 4) if (bits.data[k] > 127) { cols.push(x); rows.push(y); }
        const ends = list => list.reduce(([a, b], v) => [Math.min(a, v), Math.max(b, v + 1)], [1e9, 0]), [l, r] = ends(cols), [t, b] = ends(rows), em = (W * 0.87 - 3) / (1 + 1 / 36 * (b - t) / (r - l)) / (r - l), rim = 1.4 + (b - t) * em / 72;
        const number = { text: year, stretch: 75, size: S * em, left: (60 - l) * em, rise: (S * 1.1 - t) * em, width: (r - l) * em, height: (b - t) * em }, at = { x: W * 0.065 + rim, y: H - 38 - rim - number.height };
        const scale = (at.y + 4 - 6) / foot * size, light = { lamp: { x: W * 0.5 - H * 1.9, y: -H * 7, z: H * 12 }, glow: H * 17.5 }, sheet = () => { const pen = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d'); pen.imageSmoothingQuality = 'high'; pen.drawImage(scene.canvas, 0, 0, w, h); return pen; };
        const maps = await scene.maps(code); scene.draw({ code, maps: { ...maps, cut: maps.lit }, width: W, height: H, dpr: D * FINE, paint: WALL, ...light, number: scene.number(number), at, bag: { x: W / 2 + middle * scale, y: 6, scale, angle: 0, tail: 0 } }); const pen = sheet();
        scene.draw({ code, maps: await scene.maps(code, true), width: W, height: H, dpr: D * FINE, paint: WALL, ...light }); const wall = sheet().getImageData(0, 0, w, h).data, all = pen.getImageData(0, 0, w, h), flat = [1, 3, 5].map(i => parseInt(WALL.slice(i, i + 2), 16));
        all.data.forEach((v, i) => { if (i % 4 < 3) all.data[i] = v * flat[i % 4] / wall[i]; }); pen.putImageData(all, 0, 0); (window.hung = window.hung || {})[year] = pen.canvas; return pen.canvas.toDataURL('image/webp', 0.8);
    }, [year, code, photo, foot, middle, size, bind, w, WALL]);
    // What a link to the home page shows: the same four, and the headline.
    const share = () => page.evaluate(([WALL]) => {
        const pen = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 }).getContext('2d'); pen.fillStyle = WALL; pen.fillRect(0, 0, 1200, 630); pen.imageSmoothingQuality = 'high'; Object.values(hung).forEach((c, i) => pen.drawImage(c, 48 + i * 283.9 - 0.065 * 290, 196, 290, 290 * c.height / c.width));     // the first year begins and the last one ends with the headline
        pen.fillStyle = '#000'; pen.font = '900 condensed 100px Archivo'; const text = 'One backpack, four fronts', size = 100 * 1104 / pen.measureText(text).width; pen.font = `900 condensed ${size}px Archivo`; pen.fillText(text, 48, 150);
        const lamp = pen.createRadialGradient(408, 0, 0, 408, 0, 1000); lamp.addColorStop(0.3, '#0000'); lamp.addColorStop(1, '#0000001e'); pen.fillStyle = lamp; pen.fillRect(0, 0, 1200, 630); return pen.canvas.toDataURL('image/jpeg', 0.86);
    }, [WALL]);

    const bags = await page.evaluate(() => [...RPM.bagOf.values()].map(b => ({ code: b.code, seen: !!b.look }))), jobs = [];
    for (const b of bags) if (!only.length || only.includes(b.code)) jobs.push([b, `${b.code}.webp`, TILE, false, 'image/webp'], [b, `share/${b.code}.jpg`, SHARE, true, 'image/jpeg']);
    jobs.sort((a, b) => b[0].seen - a[0].seen);                                // the outlines clear the page, so they come last
    let bytes = 0;
    for (const [bag, file, size, wide, type] of jobs) {
        const data = Buffer.from((await (bag.seen ? lit : outline)([bag.code, size, wide, type])).split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, file), data); bytes += data.length;
        process.stdout.write(`\r${file} ${(data.length / 1024).toFixed(0)} KB        `);
    }
    if (!only.length || only.includes('HOME')) {
        for (const w of WIDTHS) for (const [year, f] of Object.entries(FRONTS)) { const file = `front-${year}-${w}.webp`, data = Buffer.from((await front([year, f, w, WALL])).split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, file), data); bytes += data.length; process.stdout.write(`\r${file} ${(data.length / 1024).toFixed(0)} KB        `); }
        fs.writeFileSync(path.join(ROOT, 'photos', 'share.jpg'), Buffer.from((await share()).split(',')[1], 'base64'));
    }
    if (!only.length || only.includes('ESSAY')) for (const w of WIDTHS) { const file = `zero-${w}.webp`, data = Buffer.from((await front(['2007', ZERO, w, WALL])).split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, file), data); bytes += data.length; process.stdout.write(`\r${file} ${(data.length / 1024).toFixed(0)} KB        `); }
    console.log(`\n${jobs.length} pictures, ${(bytes / 1048576).toFixed(1)} MB.`); await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
