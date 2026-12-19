#!/usr/bin/env node
/* Walks through the whole site in a browser and says what does not work.

     node scripts/test_site.js                            the copy in this folder
     node scripts/test_site.js https://rpmarchive.net     the one online

   Checks every link and picture, every kind of page at six screen sizes, the search, the filters, the old addresses and the
   keyboard. Needs Playwright (npm i playwright). It says nothing about the corpus: scripts/check_corpus.py does that. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.csv': 'text/csv', '.xml': 'text/xml', '.txt': 'text/plain' };
// Like GitHub Pages: folders show their index.html, anything missing shows 404.html.
const server = http.createServer((req, res) => {
    const at = decodeURIComponent(req.url.split('?')[0]); let file = path.join(ROOT, path.normalize(at));
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) { if (!at.endsWith('/')) { res.writeHead(301, { Location: at + '/' }); res.end(); return; } file = path.join(file, 'index.html'); }
    const there = file.startsWith(ROOT) && fs.existsSync(file); if (!there) file = path.join(ROOT, '404.html');
    res.writeHead(there ? 200 : 404, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
let passed = 0; const failed = [];
const check = (ok, what, more = '') => { if (ok) passed++; else { failed.push(`${what}${more ? `: ${more}` : ''}`); console.log(`  ✗ ${what}${more ? `: ${more}` : ''}`); } };
const SIZES = [[320, 640, true], [390, 844, true], [844, 390, true], [768, 1024, true], [1440, 900, false], [1920, 1080, false]];
const KINDS = ['/', '/bags/', '/bags/?by=year', '/bags/?by=model', '/bags/?color=flowers', '/bags/?q=camo', '/bags/BA2037-089/', '/bags/BA2037-330/', '/bags/BA2037/', '/bags/FN4765-010/', '/bags/BA5403-010/', '/bags/CZ1863-010/', '/bags/BA5130-001/', '/bags/BA5403/', '/history/', '/essay/', '/about/', '/nothing/here/'];
// what is typed: what should come back
const SEARCHES = {
    'BA5403-010': { sure: 'BA5403-010' }, 'ba5403 010': { sure: 'BA5403-010' }, 'BA5403010': { sure: 'BA5403-010' }, ' ba5403–010 ': { sure: 'BA5403-010' }, 'BA54O3 O1O': { sure: 'BA5403-010' }, '5403010': { sure: 'BA5403-010' }, '5403 010': { sure: 'BA5403-010' }, 'BA2037 089': { sure: 'BA2037-089' }, 'BA2037 330': { sure: 'BA2037-330' }, 'BA2037-222': { only: ['BA2037-330'], says: 'The label says BA2037-330' }, 'ba2037 223': { only: ['BA2037-330'] }, 'BA2037': { n: 2 }, 'FN4765 010': { sure: 'FN4765-010' }, 'japan': { only: ['FN4765-010'] }, '2023': { only: ['FN4765-010'] }, '052023 ESM SS': { n: 0, says: 'made in May 2023' }, 'cz1863 010': { sure: 'CZ1863-010' }, '1863010': { sure: 'CZ1863-010' },
    'BA5403': { n: 20 }, '5403': { n: 20 }, 'BA54': { has: ['BA5403-010', 'BA5404-011'] }, '089': { only: ['BA2037-089'] }, '330': { only: ['BA2037-330'] }, '2007': { n: 2 }, '451': { has: ['BA5403-451', 'BA5130-451'], n: 2 }, 'BA5403 45': { only: ['BA5403-451'] }, '2019': { all: 'when', is: '2019' }, '2010': { n: 0, says: 'Nothing is dated 2010' },
    '062007 ESM': { n: 0, says: 'made in June 2007' }, '042007 ESM': { n: 0, says: 'made in April 2007' }, '022014': { n: 0, says: 'made in February 2014' }, 'ESM': { n: 0, says: 'factory' }, 'BA5403-999': { n: 20, says: 'not in the archive yet' }, 'BA5403-011': { first: 'BA5403-010', says: 'not in the archive yet' }, 'BA5493-010': { has: ['BA5403-010'], says: 'One digit away' }, 'BA5971': { n: 0, says: 'Nike Sportswear' }, 'FD7544 010': { n: 0, says: 'Nike Sportswear' }, 'BA2318': { n: 0, says: 'early RPM' }, 'BA3241': { n: 0, says: 'withdrawn' }, 'ZZ9999-001': { n: 0, says: 'turned up' },
    'black': { has: ['BA5403-010', 'BA2037-089'] }, 'grey': { has: ['BA5403-065'] }, 'gray': { has: ['BA5403-065'] }, 'Navy': { has: ['BA5403-411'] }, 'camo': { has: ['BA4592-311', 'BA6118-220'] }, 'camouflage': { has: ['BA4592-311'] }, 'desert camo': { only: ['BA6118-220'] }, 'floral': { has: ['BA5404-011', 'CN6809-010'] }, 'hibiscus': { only: ['BA5131-013'] }, 'catalina': { only: ['DR6426-482'] }, 'doernbecher': { only: ['DR6426-482'] }, 'duffel': { has: ['CZ1863-010'] }, 'duffle bag': { has: ['CZ1863-010'] }, 'waist pack': { has: ['CZ1865-010'] }, 'fanny pack': { has: ['CZ1865-010'] }, 'buckles': { has: ['BA4592-893', 'BA2037-089', 'BA2037-330'] }, 'loden': { only: ['BA2037-330'] }, 'tan': { has: ['BA2037-330'] }, 'olive': { has: ['BA2037-330', 'BA5403-223'] }, 'khaki': { has: ['BA2037-330', 'BA4592-220'] }, 'green': { has: ['BA2037-330', 'BA5403-333'] }, 'elephant': { only: ['BA2037-089', 'BA2037-330'] }, 'midnight navy': { has: ['BA5403-410'] }, 'zebra': { n: 0, says: 'Nothing here' }, 'nike sb rpm': { n: 65 }, '<b>x</b>': { n: 0 },
};

(async () => {
    let base = (process.argv[2] || '').replace(/\/$/, ''); if (!base) { await new Promise(ok => server.listen(0, '127.0.0.1', ok)); base = `http://127.0.0.1:${server.address().port}`; }
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const open = async ([width, height, touch], more = {}) => {
        const c = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce', ...more }); if (more.javaScriptEnabled !== false) await c.addInitScript(() => { window.drawAnyway = true; });
        const p = await c.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && p.errors.push(`${m.text()} ${m.location().url}`)); p.on('requestfailed', r => r.failure() && !/ERR_ABORTED/.test(r.failure().errorText) && p.errors.push(`${r.url()} ${r.failure().errorText}`)); return p;
    };

    console.log('Links, pictures and titles');
    const fetched = new Map(), p = await open(SIZES[4], { javaScriptEnabled: false }), get = url => { if (!fetched.has(url)) fetched.set(url, p.request.get(url).then(async r => ({ ok: r.ok(), text: /html|xml/.test(r.headers()['content-type'] || '') ? await r.text() : '' }))); return fetched.get(url); };
    const map = (await get(`${base}/sitemap.xml`)).text.match(/<loc>[^<]+/g).map(x => x.slice(5).replace('https://rpmarchive.net', base)), titles = new Map(), seen = new Set(); check(map.length > 70, 'the sitemap lists the pages', String(map.length));
    for (const url of map) {
        const { ok, text } = await get(url); check(ok, `${url} loads`); if (url.endsWith('/research/')) continue;
        const title = (text.match(/<title>([^<]*)/) || [])[1], about = (text.match(/name="description" content="([^"]*)/) || [])[1]; check(title && about, `${url} has a title and a description`); check(!titles.has(title), `${url} has a title of its own`, title); titles.set(title, url); check((text.match(/<h1[ >]/g) || []).length === 1, `${url} has one main heading`);
        const body = text.replace(/<script[\s\S]*?<\/script>/g, ''), ids = new Set((body.match(/ id="[^"]+/g) || []).map(x => x.slice(5)));
        for (const [, kind, ref] of text.matchAll(/ (href|src|content)="([^"]+)"/g)) {
            const to = ref.replace(/&amp;/g, '&').replace('https://rpmarchive.net', base); if (kind === 'content' && !/\.(jpg|webp)$/.test(to)) continue; if (to.startsWith('#')) { check(to === '#' || ids.has(to.slice(1)), `${url} → ${to} leads somewhere`); continue; } if (!to.startsWith('/') && !to.startsWith(base)) continue;
            const full = to.startsWith('/') ? base + to : to; if (seen.has(full)) continue; seen.add(full); const [page, hash] = full.split('#'), got = await get(page.split('?')[0]); check(got.ok, `${full} exists`, `linked from ${url}`);
            if (hash && !hash.startsWith('/') && got.text) check(new RegExp(` id="${hash}"`).test(got.text), `${full} leads to a place on the page`);
        }
    }
    console.log(`  ${map.length} pages, ${seen.size} different addresses in them`);

    for (const size of SIZES) {
        console.log(`${size[0]} × ${size[1]}${size[2] ? ', touch' : ''}`); const p = await open(size);
        for (const url of KINDS) {
            p.errors.length = 0; await p.goto(base + url, { waitUntil: 'load' }); await p.waitForTimeout(300);
            const height = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < Math.min(height, 14000); y += size[1] * 0.8) { await p.evaluate(to => scrollTo(0, to), y); await p.waitForTimeout(40); }
            await p.waitForTimeout(250); const state = await p.evaluate(() => {
                const wide = [...document.querySelectorAll('main *, header *, footer *')].filter(x => { const r = x.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && !x.closest('.chips, .years, canvas, svg, .spectrum') && getComputedStyle(x).position !== 'fixed'; }).slice(0, 3).map(x => x.className || x.tagName);
                return { over: document.documentElement.scrollWidth - innerWidth, wide, broken: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.src), small: matchMedia('(pointer: coarse)').matches ? [...document.querySelectorAll('button, .button, .strap a, .chips button, input:not([type=range])')].filter(x => { const r = x.getBoundingClientRect(); return r.width && r.height < 40; }).map(x => x.className || x.tagName).slice(0, 4) : [], tiny: [...document.querySelectorAll('main p, main dd, main li, main a, main small')].filter(x => x.innerText && x.offsetParent && parseFloat(getComputedStyle(x).fontSize) < 11).map(x => x.className || x.tagName).slice(0, 3) };
            });
            check(state.over <= 0, `${url} does not scroll sideways`, `${state.over}px`); check(!state.wide.length, `${url} keeps inside the screen`, state.wide.join(' | ')); check(!state.broken.length, `${url} shows its pictures`, state.broken.join(' ')); check(!state.small.length, `${url} has buttons big enough for a thumb`, state.small.join(' | ')); check(!state.tiny.length, `${url} has no tiny type`, state.tiny.join(' | ')); check(!p.errors.length, `${url} runs without errors`, p.errors.join(' | ').slice(0, 300));
        }
        await p.context().close();
    }

    console.log('Search'); const q = await open(SIZES[4]); await q.goto(`${base}/bags/`); await q.waitForFunction(() => window.RPM);
    for (const [typed, want] of Object.entries(SEARCHES)) {
        const got = await q.evaluate(t => { const r = RPM.lookUp(t); return r && { sure: r.sure && r.sure.code, list: r.list.map(b => b.code), when: r.list.map(b => b.when), say: (r.say || '').replace(/<[^>]+>/g, '') }; }, typed), it = `“${typed}”`; if (!got) { check(false, it, 'no answer'); continue; }
        if ('sure' in want) check(got.sure === want.sure, it, `${got.sure || got.list.slice(0, 4)}`); if ('n' in want) check(got.list.length === want.n, `${it} finds ${want.n}`, `${got.list.length}`); if (want.has) check(want.has.every(c => got.list.includes(c)), `${it} finds ${want.has}`, got.list.slice(0, 8).join(' ')); if (want.only) check(String(got.list) === String(want.only), `${it} finds only ${want.only}`, got.list.slice(0, 8).join(' ')); if (want.first) check(got.list[0] === want.first, `${it} puts ${want.first} first`, got.list[0]); if (want.says) check(got.say.includes(want.says), `${it} says “${want.says}”`, got.say); if (want.all) check(got.list.length && got[want.all].every(v => v.startsWith(want.is)), `${it} finds only ${want.is}`);
    }
    const everyOne = await q.evaluate(() => BAGS.filter(b => [b.code, b.code.replace('-', ' '), b.code.replace('-', ''), b.code.toLowerCase()].some(t => (RPM.lookUp(t).sure || {}).code !== b.code)).map(b => b.code)); check(!everyOne.length, 'every code finds its bag, however it is written', everyOne.join(' '));

    console.log('Moving about'); const visible = () => q.evaluate(() => [...document.querySelectorAll('[data-wall-all] .tile')].map(a => a.dataset.code));
    check((await visible()).length === 65, 'the wall holds 65 bags'); await q.click('[data-order=model]'); check(q.url().endsWith('?by=model') && (await visible()).length === 65, 'hung by model'); await q.click('[data-only=BA5403]'); check((await visible()).length === 20 && /model=BA5403/.test(q.url()), 'only BA5403'); await q.click('[data-order=year]'); await q.click('[data-only="2019"]'); const in2019 = await visible(); check(in2019.length > 5 && /year=2019/.test(q.url()), 'only 2019', String(in2019.length)); await q.click('[data-only=""]'); check((await visible()).length === 65, 'all of them again');
    await q.fill('[data-filter] input', 'camo'); check((await visible()).length === 10 && /q=camo/.test(q.url()), 'typing narrows the wall'); await q.reload(); await q.waitForFunction(() => window.RPM); check((await visible()).length === 10, 'and the address keeps it'); await q.fill('[data-filter] input', 'BA5403 010'); await q.press('[data-filter] input', 'Enter'); await q.waitForURL('**/bags/BA5403-010/'); check(true, 'Enter on a full code opens the bag');
    await q.waitForFunction(() => window.RPM && RPM.shown); await q.click('[data-step="1"]'); await q.waitForURL('**/bags/BA4592-007/'); await q.waitForFunction(() => /BA4592-007/.test(document.title) && document.querySelector('#below .code').textContent.includes('007')); check(await q.evaluate(() => document.querySelector('[data-is=code]').textContent === 'BA4592-007' && document.querySelector('[data-is=name]').textContent.trim() === 'Black / White'), 'the next bag brings its own name, label and address'); await q.keyboard.press('ArrowLeft'); await q.waitForURL('**/bags/BA5403-010/'); check(true, 'the arrow keys step too');
    await q.goto(`${base}/`); await q.waitForFunction(() => window.RPM && RPM.shown); await q.keyboard.press('/'); check(await q.evaluate(() => document.querySelector('#finder').open && document.activeElement.type === 'search'), '/ opens the search, ready to type'); await q.keyboard.type('ba2037 089'); await q.keyboard.press('Enter'); await q.waitForURL('**/bags/BA2037-089/'); check(true, 'Enter opens the one that fits');
    await q.waitForFunction(() => window.RPM && RPM.shown); await q.click('a[data-zoom]'); check(await q.evaluate(() => document.querySelector('#zoom').open), 'a photograph opens large'); await q.keyboard.press('Escape'); check(await q.evaluate(() => !document.querySelector('#zoom').open), 'and Escape closes it'); await q.click('[data-find]'); await q.click('#finder .shut'); check(await q.evaluate(() => !document.querySelector('#finder').open), 'the search closes');
    await q.goto(`${base}/`); await q.waitForFunction(() => window.RPM && RPM.shown); await q.click('[data-step="1"]'); await q.waitForFunction(() => document.querySelector('[data-is=link]').textContent === 'See FN4765-010'); check(true, 'the home wall changes bags'); await q.fill('#seek', '5403 333'); check(await q.evaluate(() => document.querySelector('.seek .hits .hit').getAttribute('href') === '/bags/BA5403-333/'), 'the field on the home page answers'); await q.click('.seek .hit'); await q.waitForURL('**/bags/BA5403-333/'); check(true, 'and leads to the bag'); await q.goBack(); check(q.url() === `${base}/`, 'and back');

    console.log('Old addresses'); for (const [was, is] of [['/#/code/BA5403-010', '/bags/BA5403-010/'], ['/#/unit/RPM-UNIT-001', '/bags/BA2037-089/'], ['/#/catalog', '/bags/'], ['/#/bags', '/bags/'], ['/#/essays/essay-01', '/essay/'], ['/#/claim/RPM-CLAIM-003', '/research/#/claim/RPM-CLAIM-003'], ['/#/sources', '/research/#/sources'], ['/bags/ba5403-010', '/bags/BA5403-010/'], ['/BA5403010', '/bags/BA5403-010/'], ['/bags/BA6118/', '/bags/BA6118-220/'], ['/#/legacy/BA2037-222', '/bags/BA2037-330/'], ['/bags/BA2037-223/', '/bags/BA2037-330/']]) {
        await q.goto('about:blank'); await q.goto(base + was, { waitUntil: 'load' }).catch(() => {}); await q.waitForURL(u => u.href === base + is, { timeout: 4000 }).catch(() => {}); check(q.url() === base + is, `${was} leads to ${is}`, q.url());
    }
    await q.goto(`${base}/`); await q.evaluate(() => { location.hash = '#/code/BA5404-011'; }); await q.waitForURL('**/bags/BA5404-011/').catch(() => {}); check(q.url() === `${base}/bags/BA5404-011/`, 'an old address works from the home page too', q.url());
    console.log('Research files'); for (const at of ['', '#/catalog', '#/claims', '#/claim/RPM-CLAIM-001', '#/gaps', '#/sources', '#/source/RPM-SOURCE-005', '#/unit/RPM-UNIT-001', '#/unit/RPM-UNIT-002', '#/unit/RPM-UNIT-003', '#/claim/RPM-CLAIM-028', '#/code/FN4765', '#/claim/RPM-CLAIM-026', '#/code/BA2037', '#/code/BA2037-330', '#/code/BA5403-010', '#/code/BA5403', '#/essays/essay-01']) { q.errors.length = 0; await q.goto('about:blank'); await q.goto(`${base}/research/${at}`); await q.waitForFunction(() => !/Loading the corpus/.test(document.querySelector('#main').textContent)); check(await q.evaluate(() => document.querySelectorAll('#main h1').length === 1 && !/could not be loaded|There is no/.test(document.querySelector('#main').textContent)), `/research/${at} opens`); check(!q.errors.filter(e => !/api\.github/.test(e)).length, `/research/${at} runs without errors`, q.errors.join(' | ').slice(0, 200)); }

    console.log('Without scripts'); const n = await open(SIZES[1], { javaScriptEnabled: false }); for (const url of ['/', '/bags/', '/bags/BA5403-010/', '/history/', '/essay/', '/about/']) { await n.goto(base + url); const t = await n.innerText('main'); check(t.length > 150 && (await n.evaluate(() => 1).catch(() => 1)), `${url} can be read`, `${t.length} characters`); }
    check(await (await n.goto(`${base}/bags/`)) && (await n.locator('.tile').count()) === 65, 'all 65 bags are there without scripts');
    console.log(`\n${passed} passed, ${failed.length} failed.`); await browser.close(); server.close(); process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
