#!/usr/bin/env node
/* Keeps a still picture of every bag in pictures/: what a wall of bags shows until a mouse comes near one, what a browser
   without WebGL shows, and what a shared link shows.

     node scripts/draw.js                          draws all of them again (about half a minute)
     node scripts/draw.js BA5403-010 BA6118-220    only these

   Run scripts/build.py first: the pictures are drawn by the site itself, in a browser. Needs Playwright (npm i playwright). */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'pictures'), only = process.argv.slice(2).map(s => s.toUpperCase());
const TILE = [720, 1052], SHARE = [1200, 630], ERAS = { 2007: 'BA2037-089', 2013: 'BA4592-893', 2015: 'BA5130-744', 2017: 'BA5403-333' };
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

    // A bag with a look is drawn by the scene; one without gets its outline in chalk on dark nylon.
    const lit = ([code, text, [w, h], wide, type]) => page.evaluate(async ([code, text, w, h, wide, type]) => {
        const D = 2, FINE = 2, bag = { ...RPM.bagOf.get(code), ...(text && { text }) }, plan = (wide ? RPM.widePlan : RPM.tilePlan)(bag, w / D, h / D);
        const scene = (window.press = window.press || Scene.make(document.createElement('canvas'), LOOK, { numbersKept: 4 })); await scene.compiled; const maps = await scene.maps(code);
        scene.draw({ code, maps, width: w / D, height: h / D, dpr: D * FINE, paint: bag.look.paint, lamp: plan.lamp, glow: plan.glow, number: scene.number(plan.number), at: plan.at, peg: !bag.look.photo, bag: { ...plan.bag, angle: ((parseInt(bag.no, 10) * 7) % 5 - 2) * 0.008, tail: 0 } });
        const small = Object.assign(document.createElement('canvas'), { width: w, height: h }), pen = small.getContext('2d'); pen.imageSmoothingQuality = 'high'; pen.drawImage(scene.canvas, 0, 0, w, h);      // drawn twice as fine, then shrunk
        return small.toDataURL(type, type === 'image/jpeg' ? 0.82 : 0.78);
    }, [code, text, w, h, wide, type]);
    const outline = async ([code, , [w, h], wide, type]) => {
        await page.evaluate(([code, w, h, wide]) => {
            document.body.className = 'blank'; document.body.style.cssText = `width:${w}px;height:${h}px;overflow:hidden;position:relative`;
            const bag = RPM.bagOf.get(code); document.body.innerHTML = RPM.chalk(bag, (wide ? RPM.widePlan : RPM.tilePlan)(bag, w, h)); document.querySelector('svg').style.cssText = `position:absolute;inset:0;width:${w}px;height:${h}px`;
        }, [code, w, h, wide]);
        const shot = await page.screenshot({ clip: { x: 0, y: 0, width: w, height: h } });
        return page.evaluate(async ([png, type]) => { const i = new Image(); i.src = `data:image/png;base64,${png}`; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }); c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL(type, 0.8); }, [shot.toString('base64'), type]);
    };

    const bags = await page.evaluate(() => [...RPM.bagOf.values()].map(b => ({ code: b.code, seen: !!b.look }))), jobs = [];
    for (const b of bags) if (!only.length || only.includes(b.code)) jobs.push([b, `${b.code}.webp`, '', TILE, false, 'image/webp'], [b, `share/${b.code}.jpg`, '', SHARE, true, 'image/jpeg']);
    for (const [year, code] of Object.entries(ERAS)) if (!only.length || only.includes(code)) jobs.push([bags.find(b => b.code === code), `era-${year}.webp`, year, TILE, false, 'image/webp']);
    jobs.sort((a, b) => b[0].seen - a[0].seen);                                // the outlines clear the page, so they come last
    let bytes = 0;
    for (const [bag, file, text, size, wide, type] of jobs) {
        const data = Buffer.from((await (bag.seen ? lit : outline)([bag.code, text, size, wide, type])).split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, file), data); bytes += data.length;
        process.stdout.write(`\r${file} ${(data.length / 1024).toFixed(0)} KB        `);
    }
    console.log(`\n${jobs.length} pictures, ${(bytes / 1048576).toFixed(1)} MB.`); await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
