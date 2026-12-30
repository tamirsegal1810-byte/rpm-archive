/* RPM Archive: what moves. Every page can be read without this file. With it the walls are lit, the bags swing, the
   search answers as you type and the collection can be hung in another order.

   window.LOOK   how each bag looks (cloth/look.js)      window.Scene   draws one lit wall (cloth/scene.js)
   window.BAGS   what is known of each (bags.js, written by scripts/build.py) */
(() => {
    'use strict';
    if (!window.LOOK || !window.BAGS || typeof Scene === 'undefined') { document.documentElement.className = ''; return; }      // something did not arrive: the still pages do
    const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const LOOK = window.LOOK, MODELS = window.MODELS, KINDS = window.KINDS;
    const BAGS = window.BAGS.map(b => ({ ...b, base: b.code.slice(0, 6), no: b.code.slice(7), look: LOOK[b.code] }));
    const bagOf = new Map(BAGS.map(b => [b.code, b])), WALL = window.WALL.map(c => bagOf.get(c));
    const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
    const shade = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ink = paint => (shade(paint) > 0.179 ? '#000' : '#fff');             // black or white, whichever reads better on the paint
    const coat = b => `--paint:${b.look.paint};--on:${ink(b.look.paint)}`;
    const nameHtml = b => b.parts.map((p, i, all) => `<span class="whole">${esc(p)}${i < all.length - 1 ? '&nbsp;/' : ''}</span>`).join(' ');
    const phone = matchMedia('(max-width: 47.99rem)').matches;
    const fonts = document.fonts.load('900 100px Archivo', '0123456789').catch(() => {});

    // ---------- Where things hang ----------
    const SIZE = { pack: [96, 161], duffle: [126, 124], waist: [86, 106] };    // a bag with its loose ends, in the scene's units
    const photo = b => b.look && b.look.photo && b.look.reach, sizeOf = b => (photo(b) ? [88, photo(b)[1]] : SIZE[(b.look && b.look.shape) || 'pack']), small = b => b.look && b.look.shape;
    // A number set in whichever width fills its box best.
    const setNumber = (text, w, h, widths = [62, 75, 87, 100]) => widths.map(s => Scene.fit(text, w, h, s)).sort((a, b) => b.width * b.height - a.width * a.height)[0];
    function tilePlan(b, w, h) {                                               // the words at the foot, the number on them, the bag down to the number's shoulders
        const [bw, bh] = sizeOf(b), number = setNumber(b.text || b.no, w * 0.87, h * 0.225), top = h * 0.8 - number.height, hang = h * 0.03;
        return { w, h, number, at: { x: (w - number.width) / 2, y: top }, bag: { x: w / 2, y: hang, scale: Math.min((top + number.height * 0.2 - hang) / (photo(b) ? Math.max(photo(b)[0] * 1.06, Math.min(129, bh * 0.97)) : small(b) ? bh : 144), w * 0.84 / bw) }, peg: true, lamp: { x: w * 0.28, y: h * 0.16, z: h * 0.4 }, glow: h * 0.86 };
    }
    function widePlan(b, w, h) {                                               // the number on the left, the bag as tall as the wall on the right
        const [bw, bh] = sizeOf(b), hang = h * 0.035, scale = Math.min((h * 0.975 - hang) / bh, w * 0.36 / bw), x = w - Math.max(bw * scale * 0.58, Math.min(w * 0.2, h * 0.75)), left = h * 0.07;
        const number = setNumber(b.text || b.no, x - bw * scale * 0.56 - left * 1.5, h * 0.62, [62, 75, 87, 100, 112, 125]);
        return { w, h, number, at: { x: left, y: (h - number.height) / 2 }, bag: { x, y: hang, scale }, peg: true, lamp: { x: w * 0.4, y: h * 0.16, z: h * 0.5 }, glow: Math.max(h * 0.86, w * 0.55) };
    }
    function placed(b, w, h, el) {                                             // the page says where the number and the bag go, and the drawing follows it
        const box = el.getBoundingClientRect(), spot = $('.num', el), hook = $('.hook', el).getBoundingClientRect(), [bw, bh] = sizeOf(b);
        let number = null, at = { x: 0, y: 0 };
        if (spot) { const num = spot.getBoundingClientRect(), left = num.left - box.left; number = setNumber(b.text || b.no, num.width, num.height); at = { x: getComputedStyle(spot).textAlign === 'center' ? left + (num.width - number.width) / 2 : left, y: num.top - box.top + (num.height - number.height) / 2 }; }
        return { box, hook, number, at, bw, bh };
    }
    function stagePlan(b, w, h, el) {
        const { box, hook, number, at, bw, bh } = placed(b, w, h, el), rail = $('.rail').offsetHeight;
        return { w, h, number, at, bag: { x: hook.left - box.left + hook.width / 2, y: rail - 7, scale: Math.min((hook.bottom - box.top - rail) * 0.99 / bh, hook.width * (small(b) ? (phone ? 0.72 : 0.86) : 0.96) / bw) } };
    }
    function wallPlan(b, w, h, el) {                                           // a wall further down the page: the bag hangs in from the top, in the place the page keeps for it
        const { box, hook, number, at, bw, bh } = placed(b, w, h, el), scale = Math.min(hook.height * 0.97 / bh, hook.width * (small(b) ? 0.84 : 0.94) / bw, h * 0.94 / bh);
        return { w, h, number, at, bag: { x: hook.left - box.left + hook.width / 2, y: hook.top - box.top - (hook.top - box.top < 4 ? scale * 3 : 0), scale }, peg: hook.top - box.top >= 4, lamp: { x: w * 0.4, y: h * 0.16, z: h * 0.4 }, glow: Math.max(h * 0.8, w * 0.6) };
    }

    // ---------- A bag nobody has photographed yet: the same wall, the number and the bag only outlined ----------
    const TOP = 'M38.4 88C38 80 37.600 77 36.800 74 34 58 30.500 43 27.600 34 25 25.500 18 21 8.400 21H-8.400C-18 21-25 25.500-27.600 34-30.500 43-34 58-36.800 74-37.600 77-38 80-38.400 88', panelOf = foot => `M0 29H8.600C17 29 23.400 33 25 44 26.200 56 29.600 84 31.600 100 32.600 110 33 118 33 124V${foot - 5}a5 5 0 0 1-5 5H-28a5 5 0 0 1-5-5V124C-33 118-32.600 110-31.600 100-29.600 84-26.200 56-25 44-23.400 33-17 29-8.600 29Z`;
    const POCKET = 'M33 88h7.900a6 6 0 0 1 6 6v30.400a8 8 0 0 1-8 8H33', LEFT = 'M-33 88h-7.900a6 6 0 0 0-6 6v30.400a8 8 0 0 0 8 8H-33', ARCH = 'M-11.200 21V15a11.200 14.600 0 0 1 22.400 0v6M-7.600 21V15a7.600 11 0 0 1 15.200 0v6';
    const OUTLINE = `${TOP}${panelOf(134)}${POCKET}${LEFT}${ARCH}M-35.500 133c2 5 6 8 11 8h49c5 0 9-3 11-8`, WHOLE = 'M38.500 94v34a13 13 0 0 1-13 13h-51a13 13 0 0 1-13-13V94c0-6 .5-12 1.700-20C-34 58-30.500 43-27.600 34-25 25.500-18 21-8.400 21H8.400C18 21 25 25.500 27.600 34 30.500 43 34 58 36.800 74 38 82 38.500 88 38.500 94z';
    const dashed = (line, k) => `stroke-width:${line / k};stroke-dasharray:${line * 3.3 / k} ${line * 2.3 / k}`;
    const numberSvg = (text, number, at, style) => `<text x="${at.x + number.left}" y="${at.y + number.rise}" style="font-size:${number.size}px;font-stretch:${number.stretch === 87 ? 87.5 : number.stretch}%;letter-spacing:${number.size * 0.015}px;${style}">${text}</text>`;
    function chalk(b, { w, h, number, at, bag }) {
        const line = Math.max(1.4, Math.min(w, h) / 430), set = `translate(${bag.x} ${bag.y}) scale(${bag.scale})`, mask = `m${b.code}${Math.round(w)}`;
        return `<svg class="chalk" viewBox="0 0 ${w} ${h}" aria-hidden="true"><mask id="${mask}"><rect width="${w}" height="${h}" fill="#fff"/><g transform="${set}" fill="#000" style="stroke:none"><path style="fill:#000;stroke:none" d="${WHOLE}"/></g></mask>
            <g mask="url(#${mask})">${numberSvg(b.no, number, at, dashed(line, 1))}</g><path transform="${set}" style="${dashed(line, bag.scale)}" d="${OUTLINE}"/></svg>`;      // where the bag hangs over the number, the number's lines stop
    }
    const outlineBag = `<svg class="chalk" viewBox="-52 -4 104 150" aria-hidden="true" style="flex:1 1 0;min-height:0;margin:1.2rem auto 1.6rem"><path style="${dashed(0.8, 1)}" d="${OUTLINE}"/></svg>`;

    // ---------- A flat drawing of the same, for browsers that can't light the scene, and for paper ----------
    let drawn = 0;
    function flat(b, { w, h, number, at, bag }) {
        const c = b.look, id = `f${++drawn}`, rows = Array.from({ length: 7 }, (_, i) => c.straps[i % c.straps.length]), web = c.web || c.straps[0], tiled = c.print && `/cloth/${c.print === true ? b.code : c.print}.svg`, print = !c.ends && tiled, hide = c.ends && `url(#${id}e)`, cloth = c.plain || c.ground, front = c.front || 'wide', foot = front === 'plates' ? 129.6 : 134;
        const row = number ? number.height / 7.15 : 1, loop = row * 1.42, on = c.rows || [0, 1, 2, 3, 4, 5, 6];
        const weave = `<pattern id="${id}n" width="${loop * 4}" height="${row * 7}" y="${at.y - row * 0.42}" patternUnits="userSpaceOnUse"><path fill="${c.ground}" d="M0 0h${loop * 4}v${row * 7}H0z"/>${print ? `<image href="${print}" x="${loop * 2 - row * 4.958}" width="${row * 9.917}" height="${row * 7}"/>` : ''}${rows.map((s, i) => `<path opacity=".38" d="M0 ${row * i}h${loop * 4}v${row * 0.1}H0z"/><path fill="${s}" d="M0 ${row * (i + 0.5)}h${loop * 4}v${row / 2}H0z"/>${!i && c.line ? `<path fill="${c.line}" d="M0 ${row * 0.64}h${loop * 4}v${row * 0.22}H0z"/>` : ''}<path fill="#fff" opacity=".2" d="M0 ${row * (i + 0.5)}h${loop * 4}v${row * 0.045}H0z"/><path stroke="${c.thread}" stroke-width="${row * (c.bold ? 0.06 : 0.025)}" stroke-dasharray="${row * 0.06} ${row * 0.04}" d="${[0, 1, 2, 3].map(x => `M${loop * (x + 0.5)} ${row * (i + 0.52)}v${row * 0.46}`).join('')}"/>`).join('')}</pattern>`;
        const tall = y => `${y}`, band = (y, deep, color, half, x = 0) => `<rect x="${x - half}" y="${tall(y)}" width="${half * 2}" height="${deep}" fill="${color}"/><rect x="${x - half}" y="${y}" width="${half * 2}" height=".6" fill="#fff" opacity=".22"/><rect x="${x - half}" y="${y + deep}" width="${half * 2}" height="1.500" opacity=".3"/>`;
        const sewn = (y, deep, half, x = 0) => `<path stroke="${c.thread}" stroke-width="${c.bold ? 0.9 : 0.4}" stroke-dasharray=".9 .6" d="${Array.from({ length: Math.floor(half / 8.5) * 2 + 1 }, (_, i) => `M${x + (i - Math.floor(half / 8.5)) * 8.5} ${y + 0.4}v${deep - 0.8}`).join('')}"/>`;
        const clasp = c.clasp || c.pull || web, pull = c.pull || c.handle || web;
        let body;
        if (c.photo) body = `<image href="${phone ? c.photo.replace('/construction/', '/web/') : c.photo}" x="-43.650" y="-.6" width="87.300" height="150"/>`;
        else if (c.shape) {
            const big = c.shape === 'duffle', shape = big ? 'M-50 62H50a12 12 0 0 1 12 12v45a5 5 0 0 1-5 5H-57a5 5 0 0 1-5-5V74a12 12 0 0 1 12-12z' : 'M-29 59h58a8 8 0 0 1 7 6l5 24a9 9 0 0 1-8 13.400h-66a9 9 0 0 1-8-13.400l5-24a8 8 0 0 1 7-6z', wide = big ? 58 : 34.800;
            body = `<path fill="none" stroke="${web}" stroke-width="${big ? 5 : 2.8}" d="${big ? 'M0 3l29.800 69M0 3l-29.800 69' : 'M0 3l32.800 56M0 3l-32.800 56'}"/><path fill="${cloth}" d="${shape}"/>${print ? `<path fill="url(#${id}p)" d="${shape}"/>` : ''}${big ? `<path fill="${c.foot || cloth}" d="M-62 116H62v3a5 5 0 0 1-5 5H-57a5 5 0 0 1-5-5z"/>` : ''}
                ${band(big ? 77.3 : 65.6, big ? 6.6 : 8.2, web, wide)}<path stroke="#000" stroke-width="1" opacity=".6" d="M${-wide} ${big ? 80.6 : 69.7}h${wide * 2}"/>${(big ? [[90.3, 7.6], [103.7, 7.6]] : [[79.4, 5.5], [88.8, 5.5]]).map(([y, d]) => band(y, d, web, wide) + sewn(y, d, wide)).join('')}${[-1, 1].map(x => `<rect x="${x * (big ? 29.8 : 21.9) - (big ? 4.2 : 3.2)}" y="${big ? 84 : 74}" width="${big ? 8.4 : 6.4}" height="${big ? 40 : 28}" fill="${web}"/>`).join('')}
                <rect x="${big ? 26.9 : 16.7}" y="${big ? 91.9 : 79.3}" width="${big ? 7.6 : 10.4}" height="${big ? 6.2 : 5.8}" fill="#111013"/><path fill="none" stroke="${c.bind || web}" stroke-width="2" d="${shape}"/>`;
        } else {
            const pocket = side => `<g transform="scale(${side} 1)"><path fill="${cloth}" stroke="#0005" stroke-width=".8" d="${POCKET}z"/>${print && !c.plain ? `<path fill="url(#${id}p)" d="${POCKET}z"/>` : ''}${band(106.8, 6.8, c.pocket || (front === 'buckles' ? rows[5] : rows[4]), 7, 39.7)}${band(120.1, 6.8, c.pocket || rows[6], 7, 39.7)}<rect x="34.500" y="92" width="2.300" height="12.500" fill="${c.pocket || pull}"/><rect x="34.500" y="91" width="2.300" height="3" fill="#bbb"/></g>`;
            const straps = [[57.3, 24.5, 21.8, 1], [110.5, 29.6, 27.2, 5]].filter(([, , , r]) => on.includes(r)).map(([y, reach, wide, r]) => {
                const ends = half => [-1, 1].map(x => `<rect x="${x * reach - 1.9}" y="${y - half - 1.2}" width="3.800" height="${half * 2 + 2.4}" rx="1.200" fill="none" stroke="${clasp}" stroke-width="1.300"/>`).join('');
                if (front === 'buckles') { const x = r === 1 ? -5.6 : -11.6, at_ = y + 1.4; return `${band(at_ - 3.5, 7, rows[r], reach + 3)}${hide ? `<rect x="${-reach}" y="${at_ - 3.5}" width="${reach + x - 5}" height="7" fill="${hide}"/>` : ''}${ends(3.5).replaceAll(`y="${y - 4.7}"`, `y="${y - 3.3}"`)}<rect x="${x - 6}" y="${at_ - 4.1}" width="14" height="8.200" rx="1.500" fill="${clasp}" stroke="#0007" stroke-width=".5"/><rect x="${x - 6}" y="${at_ - 4.1}" width="14" height="2.200" rx="1" fill="#fff" opacity=".18"/>`; }
                const patched = (x, y) => c.label ? `<g transform="translate(${x} ${y})"><rect x="5.700" y="52.550" width="13.400" height="9.500" rx=".5" fill="#111013"/><path fill="${c.label}" d="M8.700 54.800h7.400v1.600H8.700zM10.100 58.500h4.600v.9h-4.600z"/></g>` : '';
                if (front === 'plates' || (front === 'panel' && r === 1)) return `${band(y - 3.5, 7, c.tab || web, reach + 3)}${ends(3.5)}<rect x="${-wide}" y="${y - 5}" width="${wide * 2}" height="10" rx=".9" fill="${web}" stroke="#0006" stroke-width=".5"/><rect x="${-wide + (r === 1 ? 1.9 : 0.6)}" y="${y - (r === 1 ? 3 : 4.3)}" width="${wide * 2 - (r === 1 ? 3.8 : 1.2)}" height="${r === 1 ? 6 : 8.6}" rx=".5" fill="${rows[r]}"/>`;
                const half = r === 1 ? 4.9 : 5.2; return `${band(y - half, half * 2, rows[r], reach + 3)}${ends(half)}${front === 'panel' ? patched(6, 53.2) : r === 1 ? patched(0, 0) : ''}`;
            }).join('');
            body = `<path fill="none" stroke="${c.handle || web}" stroke-width="3.600" d="M-9.400 23V15a9.400 12.800 0 0 1 18.800 0v8"/><path stroke="${c.tab || web}" stroke-width="4.400" d="M-18 136l-1 25M18 136l1 19"/>
                <path fill="${cloth}" d="${WHOLE}"/>${print && !c.plain ? `<path fill="url(#${id}p)" d="${WHOLE}"/>` : ''}<path fill="${hide || c.foot || cloth}" d="M-38 ${foot}H38c-1 4-6 ${141 - foot}-12.500 ${141 - foot}h-51C-32 141-37 ${foot + 4}-38 ${foot}z"/><path fill="none" stroke="#000" stroke-width=".7" opacity=".5" d="M-32 88C-31 70-27 46-23 36-20 28-14 25-7 25H7C14 25 20 28 23 36 27 46 31 70 32 88"/><path fill="none" stroke="${c.bind || web}" stroke-width="2" d="${WHOLE}"/>
                ${pocket(1)}${pocket(-1)}<path fill="${c.ground}" d="${panelOf(foot)}"/>${print ? `<path fill="url(#${id}p)" d="${panelOf(foot)}"/>` : ''}<g clip-path="url(#${id}c)">${on.filter(r => front === 'buckles' || (r !== 1 && r !== 5)).map(r => band(40.3 + 13.3 * r, 6.8, rows[r], 34) + (!r && c.line ? `<rect x="-34" y="42.200" width="68" height="3" fill="${c.line}"/>` : '') + sewn(40.3 + 13.3 * r, 6.8, 34)).join('')}</g>${hide && c.label ? `<path fill="${c.label}" d="M7.600 42.600h5.800v1.240H7.600zM8.700 44.390h3.600v.72H8.700z"/>` : front === 'buckles' && c.label ? `<rect x="6.500" y="41.200" width="8.600" height="5" rx=".4" fill="#111013" stroke="${c.label}" stroke-width=".4"/>` : ''}<path fill="none" stroke="${c.bind || web}" stroke-width="1.800" d="${panelOf(foot)}"/>${straps}
                ${[-17.4, 17.4].map(x => `<rect x="${x - 2.3}" y="129" width="4.600" height="5" fill="${c.tab || web}"/><rect x="${x - 3.1}" y="132.400" width="6.200" height="11.400" rx="1.300" fill="${pull}" stroke="#0007" stroke-width=".5"/>`).join('')}`;
        }
        return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true" style="stroke:none"><defs>${number ? weave : ''}${print ? `<pattern id="${id}p" width="112" height="79" x="-60" y="-10" patternUnits="userSpaceOnUse"><image href="${print}" width="112" height="79"/></pattern>` : ''}${hide ? `<pattern id="${id}e" width="46" height="32.500" patternUnits="userSpaceOnUse"><image href="${tiled}" width="46" height="32.500"/></pattern>` : ''}<clipPath id="${id}c"><path d="${panelOf(foot)}"/></clipPath>
            <radialGradient id="${id}l" cx=".32" cy=".18" r=".95"><stop stop-color="#fff" stop-opacity=".14"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-opacity="0"/><stop offset="1" stop-opacity=".17"/></radialGradient><filter id="${id}f" x="-20%" y="-10%" width="150%" height="130%"><feDropShadow dx="4.600" dy="4.600" stdDeviation="3.200" flood-opacity=".3"/></filter></defs>
            <path fill="url(#${id}l)" d="M0 0h${w}v${h}H0z"/>${number ? `<g style="font-family:Archivo,Arial Black,sans-serif;font-weight:900">${numberSvg(b.text || b.no, number, at, `fill:url(#${id}n);stroke:${c.bind || web};stroke-width:${3 + number.height / 34}px;stroke-linejoin:round;paint-order:stroke`)}</g>` : ''}
            <g transform="translate(${bag.x} ${bag.y}) scale(${bag.scale})" filter="url(#${id}f)">${body}</g></svg>`;
    }

    // On a plain screen a still picture is drawn twice as fine and then shrunk: no steps along a slanting strap.
    const finer = (w, h, small) => (((devicePixelRatio || 1) < 1.5 && w * h < 2.2e6) || (small && (devicePixelRatio || 1) < 2.5) ? (small && devicePixelRatio >= 1.5 ? 1.5 : 2) : 1);

    // And at rest the scene looks at each point of a drawn bag more than once: twice where the points are fine already, else four times.
    const looks = () => { const sharp = devicePixelRatio || 1; return sharp < 1.5 || sharp >= 2.5 ? 2 : 4; };

    // ---------- How a bag swings: a pendulum, with its loose ends trailing behind ----------
    class Swing {
        a = 0; v = 0; tail = 0; pull = 0; held = null;
        step(dt) {
            for (let n = Math.ceil(dt / 0.009), t = dt / n; n > 0; n--) {
                if (this.held != null) { this.v += ((this.held - this.a) * 190 - this.v * 20) * t; } else this.v += (-this.a * 25 - this.v * 1.15) * t;
                this.a += this.v * t; this.pull += ((-this.v * 0.75 - this.tail) * 70 - this.pull * 9) * t; this.tail += this.pull * t;
            }
        }
        push(v) { if (!calm.matches) this.v += v; }
        get still() { return this.held == null && Math.abs(this.a) < 0.0008 && Math.abs(this.v) < 0.005 && Math.abs(this.tail) < 0.01; }
        stop() { this.a = this.v = this.tail = this.pull = 0; this.held = null; }
    }
    const TILT = 0.014;                                                        // nothing hangs quite straight

    // ---------- The stage ----------
    const stage = (() => {
        const canvas = document.createElement('canvas'), swing = new Swing(), lamp = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
        let scene, el = null, on = null, plan = null, turn = null, ticket = 0, running = false, before = 0, W = 0, H = 0, settled = Promise.resolve();
        let quality = 1, pace = 0, frames = 0, tried = null, fixed = false;
        canvas.setAttribute('aria-hidden', 'true');
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); turn = null; }); canvas.addEventListener('webglcontextrestored', () => { scene = undefined; if (el && on && open()) show(on.bag, 'still'); });
        const open = () => { if (scene === undefined) { scene = Scene.make(canvas, LOOK, { small: phone, numbersKept: 12 }); } return scene; };
        const rest = () => (W > H ? { x: W * 0.36, y: H * 0.3 } : { x: W * 0.26, y: H * 0.2 });
        const measure = bag => { const box = el.getBoundingClientRect(); W = box.width; H = box.height; return stagePlan(bag, W, H, el); };
        const atRest = () => finer(W, H);                                      // what stands still can be drawn finer than what moves
        const settle = () => draw(atRest(), { still: true });
        function draw(q, extra = {}) {
            const { bag, maps } = on, big = Math.max(W, H), dpr = Math.min(devicePixelRatio || 1, extra.still ? 3 : 2, Math.sqrt(6e6 / (W * H))) * q;
            scene.draw({
                code: bag.code, maps, width: W, height: H, dpr, paint: bag.look.paint, lamp: { x: lamp.x, y: lamp.y, z: Math.min(H * 0.36, big * 0.3) }, glow: big * 0.62, number: scene.number(plan.number), at: plan.at,
                fine: extra.still ? looks() : 1, ...extra, bag: { ...plan.bag, y: plan.bag.y - (extra.lift || 0) * H, angle: TILT + swing.a, tail: swing.tail },
            });
        }
        // Too slow? Draw coarser while things move. If that does not help, the screen itself is slow: draw it fine again.
        function keepUp(gap) {
            pace += gap; if (++frames < 10) return; const mean = pace / frames; pace = frames = 0;
            if (tried && mean > tried.mean * 0.88) { quality = tried.quality; fixed = true; } else if (mean > 26 && quality > 0.5) { tried = { mean, quality }; quality *= 0.8; } else tried = null;
        }
        const out = t => 1 - (1 - t) ** 3;
        function frame(now) {
            if (!el || !on || !scene) { running = false; return; }
            const gap = now - before, dt = Math.max(0, Math.min(0.05, gap / 1000)); before = now;
            if (!fixed && gap > 0 && gap < 250) keepUp(gap);
            const ease = 1 - Math.exp(-dt * 9); lamp.x += (aim.x - lamp.x) * ease; lamp.y += (aim.y - lamp.y) * ease;
            const extra = {};
            if (turn) {                                                        // the old bag is lifted off while the new paint goes on; then the number is sewn and the new bag dropped
                const s = Math.max(0, now - turn.at) / 1000, OUT = 0.44;
                if (turn.next && s < OUT) { extra.next = turn.next.bag.look.paint; extra.wipe = out(s / OUT) * 0.5 + s / OUT * 0.5; extra.lift = Math.min(1, s / 0.3) ** 2 * 1.05; }
                else {
                    if (turn.next) { on = turn.next; plan = measure(on.bag); turn.next = null; turn.at += OUT * 1000; swing.stop(); }
                    const u = Math.max(0, now - turn.at) / 1000; extra.grow = out(Math.min(1, u / 0.5)); extra.lift = (1 - out(Math.min(1, u / 0.42))) * 1.05;
                    if (u > 0.3 && !turn.pushed) { turn.pushed = true; swing.push(0.75 * turn.way); }
                    if (u > 0.55) { turn = null; }
                }
            }
            swing.step(dt); draw(quality, extra);
            if (turn || !swing.still || Math.hypot(aim.x - lamp.x, aim.y - lamp.y) > 0.5) requestAnimationFrame(frame);
            else { running = false; swing.stop(); settle(); }
        }
        const run = () => { if (!running && scene) { running = true; before = performance.now(); requestAnimationFrame(frame); } };

        const unsketch = () => { const old = el.querySelector(':scope > svg'); if (old) old.remove(); return !!old; };
        const sketch = bag => { unsketch(); el.insertAdjacentHTML('afterbegin', (bag.look ? flat : chalk)(bag, measure(bag))); };
        // how: 'enter' (onto an empty wall), 'turn' (paint over the last one), 'cut' (at once), 'still' (at once, no swing)
        function show(bag, how, way = 1) {
            if (!bag.look || !open()) { on = { bag }; return (settled = fonts.then(() => { if (el && on.bag === bag) sketch(bag); })); }
            const mine = ++ticket; if (calm.matches) how = 'still';
            if (!scene.can(bag.code)) setTimeout(() => fonts.then(() => { if (mine === ticket && el && scene && !scene.can(bag.code)) { sketch(bag); canvas.style.visibility = 'hidden'; } }), 600);   // slow to start: show the flat drawing meanwhile
            return (settled = Promise.all([scene.maps(bag.code), fonts]).then(([maps]) => {
                if (mine !== ticket || !el) return; const old = el.querySelector(':scope > svg'); if (old) { how = 'still'; if (calm.matches) old.remove(); else canvas.animate([{ opacity: 0 }, { opacity: 1 }], 350).onfinish = () => old.remove(); }
                const now = performance.now();
                if (how === 'turn' && on && !turn) turn = { at: now, next: { bag, maps }, way };
                else if (how === 'turn' && turn && turn.next) { turn.next = { bag, maps }; }
                else {
                    on = { bag, maps }; plan = measure(bag); turn = how === 'enter' || how === 'turn' ? { at: now, way } : null;
                    if (how === 'still') { swing.stop(); settle(); } else if (how === 'cut') swing.push(0.5 * way);
                    if (how === 'enter') swing.stop();
                }
                canvas.style.visibility = ''; run();
            }, e => { console.error(e); scene = null; canvas.remove(); if (el && mine === ticket) return show(bag, 'still'); }));           // it can't be drawn after all: flat from now on
        }
        function mount(section, bag, how = 'enter') {
            el = section; watch.observe(el);
            if (bag.look && open()) { el.prepend(canvas); const box = el.getBoundingClientRect(); W = box.width; H = box.height; Object.assign(aim, rest()); Object.assign(lamp, aim); canvas.style.visibility = 'hidden'; }
            return show(bag, how);
        }
        const watch = new ResizeObserver(() => { if (!el || !on) return; if (!scene || !on.bag.look) { show(on.bag); return; } if (canvas.style.visibility || !plan) return; const was = rest(), idle = Math.hypot(aim.x - was.x, aim.y - was.y) < 2; plan = measure(on.bag); if (idle) { Object.assign(aim, rest()); Object.assign(lamp, aim); } if (!running) settle(); });

        // The lamp follows the pointer. Brushing past a bag sets it swinging; so does taking hold of it.
        const over = (x, y) => plan && on && Math.abs(x - plan.bag.x) < sizeOf(on.bag)[0] / 2 * plan.bag.scale && y > plan.bag.y && y < plan.bag.y + sizeOf(on.bag)[1] * plan.bag.scale;
        const spot = e => { const box = el.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top]; };
        const back = () => { const r = rest(); if (Math.hypot(aim.x - r.x, aim.y - r.y) > 1) { Object.assign(aim, r); run(); } };
        let from = null;
        addEventListener('pointermove', e => {
            if (!el || !scene || !plan || (e.pointerType !== 'mouse' && !from)) return; const [x, y] = spot(e);
            if (y < 0 || y > H || x < 0 || x > W) { if (swing.held == null && !from) back(); return; }
            aim.x = x; aim.y = y; el.classList.toggle('over', over(x, y) && !calm.matches);
            if (swing.held != null) swing.held = Math.max(-0.75, Math.min(0.75, -Math.atan2(x - plan.bag.x, Math.max(60, y - plan.bag.y)))) * Math.min(1, (y - plan.bag.y) / 120);
            else if (e.pointerType === 'mouse' && over(x, y)) swing.push(Math.max(-0.5, Math.min(0.5, -e.movementX * 0.011)));
            run();
        });
        addEventListener('pointerdown', e => { if (!el || !scene || e.button || e.target.closest('a, button, .spectrum, dialog') || !e.target.closest('.stage')) return; const [x, y] = spot(e); from = { x, y, touch: e.pointerType !== 'mouse' }; if (over(x, y) && !calm.matches) { swing.held = swing.a; el.classList.add('held'); if (!from.touch) e.preventDefault(); } });
        const letGo = e => {
            if (!from) return; const [x, y] = spot(e), dx = x - from.x, dy = y - from.y, swiped = from.touch && Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4, touch = from.touch; from = null;
            swing.held = null; el.classList.remove('held'); if (touch) back(); run(); if (swiped && e.type === 'pointerup') step(dx < 0 ? 1 : -1);
        };
        addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
        return { mount, show, get lit() { return !!scene; }, get settled() { return settled; }, get section() { return el; }, ready: () => scene && scene.warm(), warm: list => scene && list.forEach(b => scene.maps(b.code).catch(() => {})) };
    })();

    // ---------- Every other lit wall: cards of cloth, the history, and a tile under the pointer ----------
    // One scene draws them all, each when it comes near; nothing is drawn twice. Phones keep the plain strips of cloth.
    const walls = (() => {
        let scene; const pen = document.createElement('canvas'), state = new Map(), due = new Set(), live = new Set(); let ticking = false, before = 0;
        const roomy = matchMedia('(min-width: 48rem) and (hover: hover)');
        const open = () => (scene === undefined ? (scene = Scene.make(pen, LOOK, { fine: 0.67, small: phone, numbersKept: 40 })) : scene);
        pen.addEventListener('webglcontextlost', e => e.preventDefault()); pen.addEventListener('webglcontextrestored', () => { scene = undefined; live.clear(); if (open()) for (const s of state.values()) { s.maps = null; s.asked = false; if (!s.done && s.near) due.add(s); } run(); });
        const near = new IntersectionObserver(list => { for (const { target, isIntersecting } of list) { const s = state.get(target); if (!s) continue; s.near = isIntersecting; if (isIntersecting && !s.done) { due.add(s); run(); } } }, { rootMargin: '500px 0px' });
        const size = new ResizeObserver(list => { for (const { target } of list) { const s = state.get(target), w = target.clientWidth, h = target.clientHeight; if (s && s.done && (Math.abs(w - s.w) > 1 || Math.abs(h - s.h) > 1)) { s.done = false; if (s.near) { due.add(s); run(); } } } });
        function clothPlan(list, w, h, el) { const card = el.parentNode.clientHeight; return { deep: h, lamp: { x: w * 0.28, y: card * 0.16 - el.offsetTop, z: card * 0.4 }, glow: card * 0.86 }; }   // the lamp hangs where it hangs on the tiles beside it
        function swatchPlan(list, w, h) { return { deep: h * 7 / 3, lamp: { x: w * 0.36, y: h - innerHeight * 0.7, z: innerHeight * 0.36 }, glow: w * 0.62, fixed: true }; }                     // the first three straps, under the stage's lamp
        function fit(s) { s.w = s.el.clientWidth; s.h = s.el.clientHeight; s.plan = s.lay(s.bag, s.w, s.h, s.el); Object.assign(s.lamp, s.plan.lamp); Object.assign(s.aim, s.plan.lamp); }
        const idle = () => new Promise(ok => { if (window.requestIdleCallback) requestIdleCallback(ok, { timeout: 400 }); else setTimeout(ok, 30); });
        const inTurn = async list => { const all = []; for (const b of list) { if (b.look.print) await idle(); all.push(await scene.maps(b.code, true)); } return all; };      // one print at a time, so nothing stutters
        function drawCloths(s, dpr) {
            const c = s.canvas, w = Math.round(s.w * dpr), h = Math.round(s.h * dpr), n = s.bag.length, wide = Math.ceil(w / n) + 1; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
            const x2d = c.getContext('2d'), cloth = scene.cloth(wide / dpr, s.plan.deep), lap = Math.min(7 * dpr, w / n / 4);
            s.bag.forEach((b, i) => {
                const x = Math.round(w * i / n); scene.draw({ code: b.code, maps: s.maps[i], width: wide / dpr, height: s.h, dpr, paint: '#262624', lamp: { ...s.lamp, x: s.lamp.x - x / dpr }, glow: s.plan.glow, number: cloth, at: { x: 0, y: 0 } }); x2d.drawImage(scene.canvas, x, 0);
                if (i) { const dim = x2d.createLinearGradient(x, 0, x + lap, 0); dim.addColorStop(0, '#000b'); dim.addColorStop(0.3, '#0005'); dim.addColorStop(1, '#0000'); x2d.fillStyle = dim; x2d.fillRect(x, 0, lap, h); }
            });
        }
        function draw(s) {
            const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4e6 / (s.w * s.h))) * (s.tile || !live.has(s) ? finer(s.w, s.h, s.tile) : 1), p = s.plan; if (s.list) { drawCloths(s, dpr); return; }
            scene.draw({ code: s.bag.code, maps: s.maps, width: s.w, height: s.h, dpr, paint: s.paint || s.bag.look.paint, lamp: s.lamp, glow: p.glow, fine: live.has(s) ? 1 : 4, number: p.number && scene.number(p.number), at: p.at, peg: p.peg && !s.bag.look.photo, bag: { ...p.bag, angle: s.tilt + s.swing.a, tail: s.swing.tail } });
            const c = s.canvas; if (c.width !== scene.canvas.width || c.height !== scene.canvas.height) { c.width = scene.canvas.width; c.height = scene.canvas.height; } c.getContext('2d').drawImage(scene.canvas, 0, 0);
        }
        function frame(now) {
            const dt = Math.max(0, Math.min(0.05, (now - before) / 1000)); before = now; let n = 0;
            for (const s of live) {
                const ease = 1 - Math.exp(-dt * 10); s.lamp.x += (s.aim.x - s.lamp.x) * ease; s.lamp.y += (s.aim.y - s.lamp.y) * ease; s.swing.step(dt); draw(s); n++;
                if (!s.over && s.swing.still && Math.hypot(s.aim.x - s.lamp.x, s.aim.y - s.lamp.y) < 0.5) { live.delete(s); if (s.tile) s.el.classList.remove('live'); }
            }
            for (const s of due) {
                if (n > 2) break;
                if (!s.maps) { if (!s.asked) { s.asked = true; (s.list ? inTurn(s.bag) : scene.maps(s.bag.code)).then(m => { s.maps = m; run(); }, e => { console.error(e); due.delete(s); s.canvas.remove(); state.delete(s.el); if (!s.list && !s.tile) sketch(s.el, s.bag, s.lay); }); } continue; }
                due.delete(s); if (!s.el.isConnected || !s.el.clientWidth) continue; fit(s); draw(s); s.done = true; n++; s.el.classList.add(s.tile ? 'live' : 'lit'); const old = s.el.querySelector(':scope > svg'); if (old) old.remove(); if (s.tile && s.over) live.add(s);
            }
            if (live.size || [...due].some(s => s.maps)) requestAnimationFrame(frame); else ticking = false;
        }
        const run = () => { if (!ticking && scene) { ticking = true; before = performance.now(); requestAnimationFrame(frame); } };
        // The flat drawing, once the wall comes near, where there is no better one.
        function sketch(el, bag, lay) {
            const put = () => fonts.then(() => { const old = $(':scope > svg', el); if (old) old.remove(); if (!(state.get(el) || {}).done) el.insertAdjacentHTML('afterbegin', flat(bag, lay(bag, el.clientWidth, el.clientHeight, el))); });
            const go = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; go.disconnect(); put(); }, { rootMargin: '500px 0px' }); go.observe(el);
        }
        function add(el, bag, lay = wallPlan) {
            const list = Array.isArray(bag); if (list && !roomy.matches) return; if (!open()) { if (!list) sketch(el, bag, lay); return; }              // a card has its strips in plain CSS already
            if (!list && !scene.can(bag.code)) setTimeout(() => { if (scene && !scene.can(bag.code)) sketch(el, bag, lay); }, 700);
            const s = { el, bag, list, lay, canvas: document.createElement('canvas'), swing: new Swing(), lamp: {}, aim: {}, tilt: list ? 0 : ((parseInt(bag.no, 10) * 7) % 5 - 2) * 0.008 };
            s.canvas.setAttribute('aria-hidden', 'true'); el.prepend(s.canvas); state.set(el, s); fonts.then(() => { near.observe(el); size.observe(el); });
            el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && s.done) stir(s, e); });
            el.addEventListener('pointerleave', () => { s.over = false; if (s.plan) Object.assign(s.aim, s.plan.lamp); });
        }
        function stir(s, e) {
            const box = s.el.getBoundingClientRect(); s.over = true; s.aim.x = e.clientX - box.left; s.aim.y = e.clientY - box.top;
            if (!s.list) s.swing.push(Math.max(-0.35, Math.min(0.35, -e.movementX * (s.tile ? 0.02 : 0.012)))); if (s.done && !calm.matches && !s.plan.fixed) { if (s.tile) s.el.classList.add('live'); live.add(s); run(); }
        }
        // A tile is a still picture until a mouse comes near it; then its bag can be swung like the one on the stage.
        function tile(el, e) {
            if (calm.matches || !roomy.matches) return; let s = state.get(el);
            if (!s) {
                if (!open()) return; const bag = bagOf.get(el.dataset.code); if (!bag || !bag.look) return;
                s = { el, bag, tile: true, lay: tilePlan, canvas: document.createElement('canvas'), swing: new Swing(), lamp: {}, aim: {}, tilt: 0 }; s.canvas.setAttribute('aria-hidden', 'true'); $('img', el).after(s.canvas); state.set(el, s); size.observe(el);
                el.addEventListener('pointerleave', () => { s.over = false; if (s.plan) Object.assign(s.aim, s.plan.lamp); });
            }
            s.near = true; s.over = true; if (s.done) stir(s, e); else fonts.then(() => { due.add(s); run(); });
        }
        addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest && e.target.closest('.tile'); if (el) tile(el, e); }, { passive: true });
        return { add, clothPlan, swatchPlan, get roomy() { return roomy.matches; } };
    })();

    // ---------- Changing what hangs on the stage ----------
    let shown = null;
    const own = () => stage.section && 'own' in stage.section.dataset;
    const cutAt = i => { const x = n => `${(100 * (i + n) / WALL.length).toFixed(3)}%`; return `0 43%, ${x(-1)} 43%, ${x(-1)} 24%, ${x(0)} 24%, ${x(0)} 0, ${x(1)} 0, ${x(1)} 24%, ${x(2)} 24%, ${x(2)} 43%, 100% 43%, 100% 100%, 0 100%`; };
    function tell(b) {                                                         // the words, and the place along the strips
        const el = stage.section, bar = $('.spectrum input', el), i = WALL.indexOf(b); if (!bar) return;
        el.style.cssText = `${coat(b)};--cut:${cutAt(i)}`; $('[data-is="name"]', el).innerHTML = nameHtml(b); $('[data-is="what"]', el).textContent = [b.look.note, b.told, b.look.open].filter(Boolean).join(' ');
        const all = $('[data-is="more"]', el), c = $('[data-is="code"]', el), t = $('[data-is="tab"]', el); if (all) { const many = (MODELS[b.base] || {}).n > 1; all.href = many ? `/bags/${b.base}/` : '/bags/'; all.textContent = many ? `All ${b.base}` : 'All bags'; } if (c) c.textContent = b.code; if (t) t.textContent = b.look.photo ? 'Photograph' : 'Drawing';
        Object.assign($('.still', el), { src: `/pictures/share/${b.code}.jpg`, alt: `${b.look.photo ? 'Photograph' : 'Drawing'}: ${b.code}, ${b.parts.join(' / ')}` }); $$('.spectrum i', el).forEach((x, n) => x.classList.toggle('at', n === i)); bar.value = i + 1; bar.setAttribute('aria-valuetext', `${b.no}, ${b.parts.join(', ')}`);
    }
    function show(b, how, way) {
        shown = b; stage.show(b, how, way);
        if (how === 'turn' && stage.lit && !calm.matches) setTimeout(() => { if (shown === b) tell(b); }, 170); else tell(b);
    }
    // On a bag's own page, moving on means moving to the next bag's page: its address, and everything under its wall.
    let later; const kept = new Map();
    const fetchBelow = code => { if (!kept.has(code)) kept.set(code, fetch(`/bags/${code}/`).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(t => { const d = new DOMParser().parseFromString(t, 'text/html'); return { below: d.getElementById('below').innerHTML, title: d.title }; }).catch(e => { kept.delete(code); throw e; })); return kept.get(code); };
    const settle = b => {
        if (!own()) return; clearTimeout(later);
        later = setTimeout(() => fetchBelow(b.code).then(({ below, title }) => { if (shown !== b) return; $('#below').innerHTML = below; document.title = title; history.replaceState(history.state, '', `/bags/${b.code}/`); }, () => { location.href = `/bags/${b.code}/`; }), 220);
    };
    function step(n) { if (!shown || !stage.section || !$('.spectrum', stage.section)) return; const i = WALL.indexOf(shown); let to = (i + n + WALL.length) % WALL.length; if (!n) while (to === i) to = Math.floor(Math.random() * WALL.length); show(WALL[to], 'turn', n || 1); settle(WALL[to]); }

    // ---------- Finding a bag ----------
    // People type what a label prints (BA5403 010), a bit of it, a color, a year, or something misread. Each gets an answer.
    const SAME = { gray: 'grey', green: 'green|loden', khaki: 'khaki|tan', tan: 'brown', beige: 'beige|brown|army', olive: 'olive|green', maroon: 'red|beetroot', burgundy: 'burgundy|red|beetroot', yellow: 'yellow|cyber|pollen|sulfur|lime', pink: 'pink|doll', teal: 'teal|sea green|bicoastal', turquoise: 'teal|sky', camouflage: 'camo', flecktarn: 'spotted', floral: 'flowers', flower: 'flowers', duffel: 'duffle', holdall: 'duffle', fanny: 'waist', hip: 'waist', bum: 'waist', charcoal: 'anthracite|dark grey', print: 'print|graphic', buckles: 'buckle', navy: 'navy|obsidian', purple: 'purple|beetroot', gold: 'gold|ochre', golden: 'golden|ochre' };
    const ASIDE = {
        BA5971: 'sportswear', FD7544: 'sportswear', BA2318: 'early', BA2049: 'early', BA3241: 'withdrawn',
    };
    for (const b of BAGS) b.known = ` ${[b.code, b.base, b.no, b.parts.join(' '), b.kind, b.look && b.look.note, b.look && b.look.shape, b.told, b.words].filter(Boolean).join(' ')} `.toLowerCase().replace(/[^a-z0-9’'-]+/g, ' ');
    const tight = b => b.code.replace('-', '');
    const apart = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); return d[a.length][b.length]; };
    const MONTHS = 'January February March April May June July August September October November December'.split(' ');
    const sendLink = code => `https://github.com/tamirsegal1810-byte/rpm-archive/issues/new?title=${encodeURIComponent(`A photo of ${code}`)}&body=${encodeURIComponent(`Code on the label: ${code}\n\nPhotos (front, back, and the label inside if you can):\n\nMay the archive show them? Whose are they, and under which name?\n`)}`;
    const ordered = list => [...WALL.filter(b => list.includes(b)), ...list.filter(b => !b.look)];
    function lookUp(text) {
        let q = text.toUpperCase().replace(/[^A-Z0-9]+/g, ''); if (!q) return null;
        const line = /^(0[1-9]|1[0-2])(20[0-2]\d)([A-Z]{3})?[A-Z]{0,2}$/.exec(q);
        if (line) return { list: [], say: `That line of the label is a date${line[3] ? ' and a factory' : ''}: made in ${MONTHS[line[1] - 1]} ${line[2]}. The code is the line above it.` };
        if (q === 'ESM' || q === 'EGN') return { list: [], say: `${q} is the factory, printed after the date. The code is the line above it.` };
        const m = /^([A-Z]{2})([0-9OIL]{2,7})$/.exec(q); if (m && /\d/.test(m[2])) q = m[1] + m[2].replace(/O/g, '0').replace(/[IL]/g, '1');      // a worn 0 read as an O
        if (/\d/.test(q) && /^[A-Z]{0,2}\d+$/.test(q)) {
            const full = /^([A-Z]{2}\d{4})(\d{3})$/.exec(q) || (/^\d{7}$/.test(q) && [0, (BAGS.find(b => b.base.endsWith(q.slice(0, 4))) || { base: `BA${q.slice(0, 4)}` }).base, q.slice(4)]);
            if (full) {
                const code = `${full[1]}-${full[2]}`, sure = bagOf.get(code); if (sure) return { list: [sure], sure };
                if (WAS[code]) return { list: [bagOf.get(WAS[code])], say: `${code} is the number this archive gave the bag before its label was read. The label says ${WAS[code]}.` };
                const kin = BAGS.filter(b => b.base === full[1]), near = BAGS.filter(b => apart(tight(b), full[1] + full[2]) === 1);
                if (kin.length) { const by = b => apart(b.no, full[2]) * 1000 + Math.abs(b.no - full[2]); return { list: [...kin].sort((a, b) => by(a) - by(b)), say: `${code} is not in the archive yet. ${full[1]} is an RPM, though, and these are its colors so far. A worn label is easy to misread, so is it one of these? <a href="${esc(sendLink(code))}">If not, send a photo</a>.` }; }
                if (ASIDE[full[1]]) return aside(full[1], code);
                if (near.length) return { list: near, say: `No bag here has the code ${code}. One digit away:` };
                return { list: [], say: `No Nike SB RPM with the code ${code} has turned up so far. If yours says RPM or looks like one, <a href="${esc(sendLink(code))}">send a photo of its label</a>.` };
            }
            if (ASIDE[q]) return aside(q, q);
            const hit = f => ordered(BAGS.filter(f));
            for (const list of [/^\d{3}$/.test(q) ? hit(b => b.no === q) : [], /^[A-Z]{2}\d{4}$/.test(q) ? hit(b => b.base === q) : [], /^\d{4}$/.test(q) ? hit(b => b.base.endsWith(q)) : [], /^20[0-2]\d$/.test(q) ? hit(b => b.when.startsWith(q)) : [], q.length > 1 ? hit(b => tight(b).includes(q)) : []]) if (list.length) return { list };
            if (q === '2009') return { list: [], say: 'One RPM is dated 2009, a turquoise one whose code is not known yet. <a href="/history/#y2009">See it in the history</a>.' };
            if (/^200[6-9]$|^201[0-2]$/.test(q)) return { list: [], say: `Nothing is dated ${q} yet. <a href="/history/">The history</a> tells what is known of those years.` };
            if (/^[A-Z]{2}\d{4}$/.test(q)) { const near = [...new Set(BAGS.filter(b => apart(b.base, q) === 1).map(b => b.base))]; return { list: BAGS.filter(b => near.includes(b.base)), say: near.length ? `No model here is called ${q}. One digit away: ${near.join(', ')}.` : `No Nike SB RPM called ${q} has turned up so far.` }; }
        }
        if (/BUZZ|LIGHTYEAR/.test(q)) return { list: [], say: 'Sellers call a turquoise RPM the Buzz Lightyear. It was on pre-order in March 2009. No label of one has turned up yet, so its code is not known. <a href="/history/#y2009">See it in the history</a>.' };
        const asked = text.toLowerCase().split(/[^a-z0-9’']+/).filter(w => w && !/^(the|a|an|and|with|in|nike|sb|rpm|bag|bags|backpack|backpacks|colou?r)$/.test(w));
        if (!asked.length) return /nike|rpm|bag|backpack/i.test(text) ? { list: ordered(BAGS) } : null;
        const list = ordered(BAGS.filter(b => asked.every(w => (SAME[w] || w).split('|').some(x => b.known.includes(` ${x}`)))));
        return { list, say: list.length ? '' : `Nothing here for “${esc(text.trim())}”. Try a color, a year, or the code on the label.` };
    }
    function aside(base, code) {
        const why = { sportswear: `${base} is an RPM too, but Nike sells it as Nike Sportswear. This archive keeps to the Nike SB ones. <a href="/which/#sportswear">What is the difference?</a>`, early: `${base} is said to be an early RPM, but no dated page that names it has turned up yet, so it is not on the walls. <a href="${esc(sendLink(code))}">A photo of its label</a> would help.`, withdrawn: `${base} was listed on this site once. No source for it was ever found, so it was <a href="/about/#corrections">withdrawn</a>.` }[ASIDE[base]];
        return { list: [], say: why };
    }
    const dated = b => b.told.replace(/^(One|This one) was made in/, 'One made in').replace(/\.$/, '') || 'No date found yet';
    const hitHtml = (b, sure) => `<li${sure ? ' style="grid-column:1/-1"' : ''}><a class="hit${sure ? ' sure' : ''}" href="/bags/${b.code}/"><img src="/pictures/${b.code}.webp" width="720" height="1052" alt="" decoding="async"><span><b>${b.code}</b>${nameHtml(b)}<small>${esc(dated(b))}</small></span></a></li>`;
    function answer(box, text, most) {
        const found = lookUp(text); box.hidden = !found; if (!found) { box.innerHTML = ''; return null; }
        const more = found.list.length > most ? `<li><a class="hit" href="/bags/?q=${encodeURIComponent(text.trim())}" style="grid-template-columns:1fr;padding-left:1.1rem"><span><b>All ${found.list.length}</b>See them on the wall</span></a></li>` : '';
        box.innerHTML = `${found.say ? `<p>${found.say}</p>` : found.sure ? '' : `<p>${count(found.list.length, 'bag')}</p>`}${found.list.length ? `<ul>${found.list.slice(0, most).map(b => hitHtml(b, b === found.sure)).join('')}${more}</ul>` : ''}`; return found;
    }
    const enter = (e, input, found) => { e.preventDefault(); if (found && found.list.length === 1) location.href = `/bags/${found.list[0].code}/`; else if (found && found.list.length && input.value.trim()) location.href = `/bags/?q=${encodeURIComponent(input.value.trim())}`; };

    // A code typed on the page that helps to find out which one it is: straight to that bag, if it is that one for certain. What needs a word first gets it on the wall.
    for (const f of $$('form[data-code]')) f.addEventListener('submit', e => { const found = lookUp($('input', f).value); if (found && !found.say && found.list.length === 1) { e.preventDefault(); location.href = `/bags/${found.list[0].code}/`; } });

    let finder = null;
    const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>', GLASS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.300 15.300 21 21"/></svg>';
    const HINT = '<div class="hint"><img src="/photos/web/RPM-UNIT-001-label.jpg" width="530" height="478" alt="A white label sewn inside a bag, printed BA2037 089 and 062007 ESM"><p><b>Look for the white label inside.</b>Its first line is the code, like BA2037 089. Part of it is enough. A color or a year works too. <a href="/which/">No label? Identify yours</a></p></div>';
    function openFinder(text = '', typed = false) {      // typed: it goes on from what was typed elsewhere, so nothing of that is marked to be written over
        if (!finder) {
            finder = document.createElement('dialog'); finder.id = 'finder'; finder.setAttribute('aria-label', 'Find a bag');
            finder.innerHTML = `<div><form action="/bags/" role="search"><span class="field"><input type="search" name="q" placeholder="Code or color" aria-label="Code or color" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="search"><button type="submit" aria-label="Search">${GLASS}</button></span><button class="shut" type="button">Close</button></form><div class="hits" role="status">${HINT}</div></div>`;
            document.body.append(finder); const input = $('input', finder), box = $('.hits', finder); let found = null;
            input.addEventListener('input', () => { found = answer(box, input.value, 12); if (!found) { box.hidden = false; box.innerHTML = HINT; } });
            $('form', finder).addEventListener('submit', e => enter(e, input, found)); $('.shut', finder).addEventListener('click', () => finder.close()); finder.addEventListener('click', e => { if (e.target === finder) finder.close(); });
        }
        finder.showModal(); const input = $('input', finder); input.value = text; input.dispatchEvent(new Event('input')); input.focus(); if (typed) input.setSelectionRange(text.length, text.length); else input.select();
    }

    // ---------- The collection: hung by color, model or year, all of it or one group ----------
    const collection = $('[data-wall-all]');
    if (collection) {
        const cells = new Map($$('.tile', collection).map(a => [a.dataset.code, a.parentNode])), marks = new Map($$('.mark', collection).map(li => [`color ${$('h2', li).textContent}`, li]));
        const chips = $('.chips'), none = $('.none'), tally = $('[data-is="count"]'), input = $('[data-filter] input'); let order = 'color', only = '', query = '';
        const strip = b => { const rows = Array.from({ length: 7 }, (_, i) => b.look.straps[i % b.look.straps.length]), pc = v => `${(v * 100 / 7).toFixed(1)}%`; return `--t:${b.look.thread};--g:${b.look.ground};background-image:linear-gradient(${rows.map((s, i) => `#0000 0 ${pc(i + 0.5)},${!i && b.look.line ? `${s} 0 ${pc(i + 0.64)},${b.look.line} 0 ${pc(i + 0.86)},` : ''}${s} 0 ${pc(i + 1)}`).join()})${b.look.print ? `,url(/cloth/${b.look.print === true ? b.code : b.look.print}.svg)` : ''}`; };
        function mark({ key, title = key, text, bags, cls = '' }) {
            const id = `${order} ${key}`; if (marks.has(id)) return marks.get(id); const li = document.createElement('li'), seen = bags.filter(b => b.look); li.className = 'mark';
            li.innerHTML = `<h2${cls ? ` class="${cls}"` : ''}>${esc(title)}</h2><p>${text}</p>${seen.length ? `<span class="cloths" aria-hidden="true">${seen.map(b => `<i style="${strip(b)}"></i>`).join('')}</span>` : outlineBag}`;
            if (seen.length) walls.add(li.lastChild, seen, walls.clothPlan); marks.set(id, li); return li;
        }
        const at = b => b.when.slice(0, 4), late = v => { const [y, m = '99', d = '99'] = v.split('-'); return `${y}-${m}-${d}`; };
        function groups() {
            if (order === 'model') {
                const first = m => BAGS.filter(b => b.base === m).map(b => b.when).filter(Boolean).sort((a, b) => late(a).localeCompare(late(b)))[0] || '9999', all = Object.keys(MODELS).sort((a, b) => late(first(a)).localeCompare(late(first(b))) || a.localeCompare(b));
                const many = all.filter(m => MODELS[m].n > 1 || m === 'BA2037'), ones = ordered(BAGS.filter(b => !many.includes(b.base)));
                return [...many.map(m => ({ key: m, text: esc(MODELS[m].text), cls: 'code', bags: ordered(BAGS.filter(b => b.base === m)) })), { key: 'One-offs', text: `${count(ones.length, 'model')}, each found in a single color.`, cls: 'long', bags: ones }];
            }
            if (order === 'year') {
                const all = [...new Set(BAGS.map(at).filter(Boolean))].sort(), list = [];
                all.forEach((y, i) => {
                    const from = i ? +all[i - 1] + 1 : +y, to = +y - 1; if (i && to >= from) list.push({ key: from === to ? `${to}` : `${from}–${String(to).slice(2)}`, text: `No bag is dated to ${from === to ? 'this year' : 'these years'}. That is a gap in what was found, not proof that none was made.`, cls: 'long', bags: [], gap: true });
                    const here = BAGS.filter(b => at(b) === y).sort((a, b) => late(a.when).localeCompare(late(b.when))); list.push({ key: y, text: `${count(here.length, 'bag')}, by the earliest date found.`, bags: here });
                });
                const rest = ordered(BAGS.filter(b => !at(b))); if (rest.length) list.push({ key: 'No date', text: `${count(rest.length, 'bag')} still to be dated.`, cls: 'long', bags: rest }); return list;
            }
            return KINDS.map(k => ({ key: k, text: '', bags: ordered(BAGS.filter(b => b.kind === k)) })).filter(g => g.bags.length);
        }
        const short = k => ({ 'Flowers and leaves': 'Flowers', 'Other prints': 'Prints' }[k] || k);
        function hang(moving) {
            const was = new Map(); if (moving && !calm.matches) for (const li of collection.children) if (cells.has((li.firstChild.dataset || {}).code)) { const r = li.getBoundingClientRect(); if (r.bottom > -300 && r.top < innerHeight + 300) was.set(li, r); }
            const all = groups(), found = query.trim() ? lookUp(query) : null; let list, n;
            if (found) { list = found.list.map(b => cells.get(b.code)); n = found.list.length; }
            else { const some = only ? all.filter(g => g.key === only) : all; list = some.flatMap(g => [mark(g), ...g.bags.map(b => cells.get(b.code))]); n = some.reduce((s, g) => s + g.bags.length, 0); }
            collection.replaceChildren(...list); none.hidden = !(found && found.say); if (found && found.say) none.innerHTML = found.say;
            tally.innerHTML = n === BAGS.length ? `${n} bags` : found && !n ? 'None<span> found</span>' : `${n} of ${BAGS.length}<span> bags</span>`;      // where the band is short of room, site.css shows the first part and leaves the rest to be said
            chips.hidden = !!found; chips.innerHTML = `<button type="button" data-only="" aria-pressed="${!only}">All</button>${all.filter(g => !g.gap).map(g => `<button type="button" data-only="${esc(g.key)}" aria-pressed="${g.key === only}">${esc(short(g.key))} <small>${g.bags.length}</small></button>`).join('')}`;
            $$('[data-order]').forEach(x => x.setAttribute('aria-pressed', x.dataset.order === order));
            const picked = $('[aria-pressed="true"]', chips); if (picked && only) chips.scrollLeft = picked.offsetLeft - chips.clientWidth / 2 + picked.offsetWidth / 2;
            for (const [li, r] of was) { if (!li.isConnected) continue; const p = li.getBoundingClientRect(), dx = r.left - p.left, dy = r.top - p.top; if ((dx || dy) && p.top < innerHeight + 300 && p.bottom > -300) li.animate([{ transform: `translate(${dx}px, ${dy}px)`, zIndex: 1 }, { transform: 'none', zIndex: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
            if (moving) { const to = new URLSearchParams(); if (query.trim()) to.set('q', query.trim()); else { if (order !== 'color') to.set('by', order); if (only) to.set(order, order === 'color' ? only.split(' ')[0].toLowerCase() : only); } history.replaceState(history.state, '', `/bags/${String(to) && '?' + to}`); }
        }
        const upTo = () => { const top = $('#bags').getBoundingClientRect().top; if (top < 0) scrollTo({ top: scrollY + top - $('.rail').offsetHeight + 1, behavior: 'instant' }); };
        addEventListener('click', e => {
            const b = e.target.closest('[data-order], [data-only]'); if (!b) return;
            if (b.dataset.order) { order = b.dataset.order; only = ''; } else only = only === b.dataset.only ? '' : b.dataset.only;
            query = input.value = ''; hang(true); upTo(); if ('only' in b.dataset) { const again = $(`[data-only="${CSS.escape(b.dataset.only)}"]`, chips); if (again) again.focus({ preventScroll: true }); }
        });
        input.addEventListener('input', () => { query = input.value; only = ''; hang(true); upTo(); });
        $('[data-filter]').addEventListener('submit', e => { e.preventDefault(); const found = lookUp(query); if (found && found.sure) location.href = `/bags/${found.sure.code}/`; else input.blur(); });
        const asked = new URLSearchParams(location.search), by = ['color', 'model', 'year'].find(k => asked.get(k)) || asked.get('by');
        if (by && ['color', 'model', 'year'].includes(by)) { order = by; const want = (asked.get(by) || '').toLowerCase(); if (want) only = (groups().find(g => g.key.toLowerCase() === want || g.key.toLowerCase().split(' ')[0] === want) || { key: '' }).key; }
        if (asked.get('q')) { query = input.value = asked.get('q'); }
        hang(false);
    }

    // ---------- A closer look at the archive's own photographs ----------
    let zoom = null;
    function look(a) {
        if (!zoom) {
            zoom = document.createElement('dialog'); zoom.id = 'zoom'; zoom.innerHTML = `<button class="shut" type="button" aria-label="Close">${CLOSE}</button><div class="view" tabindex="0"><img alt=""></div>`; document.body.append(zoom);
            const view = $('.view', zoom), img = $('img', zoom); $('.shut', zoom).addEventListener('click', () => zoom.close());
            view.addEventListener('click', e => {
                if (e.target !== img) { zoom.close(); return; } const r = img.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;      // a tap goes nearer, to that very spot; another goes back
                view.classList.toggle('near'); if (view.classList.contains('near')) view.scrollTo({ left: img.offsetWidth * fx - view.clientWidth / 2, top: img.offsetHeight * fy - view.clientHeight / 2, behavior: 'instant' });
            });
        }
        const img = $('img', zoom), small = $('img', a); $('.view', zoom).classList.remove('near'); img.src = small.currentSrc || small.src; img.alt = small.alt; const full = new Image(); full.src = a.href; full.decode().then(() => { if (zoom.open) img.src = a.href; }, () => {});
        zoom.setAttribute('aria-label', small.alt); zoom.showModal();
    }

    // ---------- The pages ----------
    const section = $('[data-stage]');
    if (section) {
        const b = bagOf.get(section.dataset.stage); shown = b;
        const ready = stage.mount(section, b, 'still' in section.dataset ? 'still' : 'enter'), bar = $('.spectrum', section);
        if (bar) { tell(b); ready.then(() => setTimeout(() => { stage.ready(); if (walls.roomy) walls.add(bar, WALL, walls.swatchPlan); }, 900)); }
    }
    for (const el of $$('[data-wall]')) { const key = el.dataset.wall, b = bagOf.get(key) || { code: key, no: '', look: LOOK[key] }; walls.add(el, el.dataset.number ? { ...b, text: el.dataset.number } : b, wallPlan); }
    for (const el of $$('[data-cloth]')) walls.add(el, el.dataset.cloth.split(',').map(c => bagOf.get(c)), walls.clothPlan);
    // A number with no bag to cut it from: only its outline
    const outlines = new ResizeObserver(list => { for (const { target: el } of list) fonts.then(() => { const w = el.clientWidth, h = el.clientHeight, text = el.dataset.outline || el.parentNode.dataset.outline; if (!w || !h) return; const number = setNumber(text, w - 4, h - 4), left = getComputedStyle(el).textAlign === 'center' ? (w - number.width) / 2 : 2; el.innerHTML = `<svg class="chalk" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" style="position:static;display:block;overflow:visible">${numberSvg(text, number, { x: left, y: (h - number.height) / 2 }, dashed(1.8, 1))}</svg>`; }); });
    for (const el of $$('.num[data-outline], [data-outline] > .num')) outlines.observe(el);
    const years = $('.years');
    if (years) {
        const links = new Map($$('a', years).map(a => [a.hash.slice(1), a])); let here = null;
        const mark = id => { if (id === here) return; here = id; links.forEach((a, k) => { if (k === id) { a.setAttribute('aria-current', 'true'); years.scrollTo({ left: a.offsetLeft - years.clientWidth / 2 + a.offsetWidth / 2, behavior: calm.matches ? 'instant' : 'smooth' }); } else a.removeAttribute('aria-current'); }); };
        const eras = $$('.era'), read = () => { const line = innerHeight * 0.45; const el = eras.filter(x => x.getBoundingClientRect().top < line).pop(); if (el) mark(el.id); else { here = null; links.forEach(a => a.removeAttribute('aria-current')); } };
        addEventListener('scroll', read, { passive: true }); read();
    }

    // On a fast line, pictures further down are sent for from three screens away. A browser by itself waits until about one and a half, and a quick scroll then finds
    // empty places. Only where the browser says that the line is fast: on a slow one they would hold up what is needed now. And only once the first screen is there.
    // Measured on a line held to 9 Mbit/s with 60 ms of delay: when a page has been open for three seconds, a quick scroll finds 1 to 3 late pictures on the first
    // page in place of 13 to 23, and 12 to 27 on the wall of bags in place of 55 to 57. A scroll that begins before the page has loaded gains little, and where
    // the browser itself looks further ahead, as on a line without delay, nothing changes
    const line = navigator.connection;
    if ('IntersectionObserver' in window && line && !line.saveData && line.downlink >= 5) addEventListener('load', () => {
        const ahead = new IntersectionObserver(list => { for (const { target, isIntersecting } of list) if (isIntersecting) { target.loading = 'eager'; ahead.unobserve(target); } }, { rootMargin: '300% 0px' });
        for (const i of $$('img[loading="lazy"]')) ahead.observe(i);
    });

    // ---------- What people do ----------
    // The field in the rail is a field: what is typed there goes on in the search, which has room for the answers. A word that is put together from several keys,
    // as in Japanese, goes over once it is whole. Without this file there is no field: site.css leaves it out, and the rail's own link leads to the wall of bags
    const hand = f => { const input = $('input', f), text = input ? input.value : ''; if (input) input.value = ''; openFinder(text, !!text); };
    for (const f of $$('form[data-find]')) {
        const input = $('input', f); f.addEventListener('submit', e => { e.preventDefault(); hand(f); });
        input.addEventListener('input', e => { if (!e.isComposing && input.value) hand(f); }); input.addEventListener('compositionend', () => { if (input.value) hand(f); });
    }
    addEventListener('click', e => {
        if (e.defaultPrevented) return; const b = e.target.closest('[data-step]'), f = e.target.closest('[data-find]'), z = e.target.closest('[data-zoom]');
        if (b) step(+b.dataset.step); else if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        else if (f) { e.preventDefault(); hand(f); } else if (z) { e.preventDefault(); look(z); }
    });
    addEventListener('input', e => { if (e.target.type === 'range' && e.target.closest('.spectrum')) { const b = WALL[e.target.value - 1]; show(b, 'cut', Math.sign(WALL.indexOf(b) - WALL.indexOf(shown)) || 1); settle(b); } });
    addEventListener('keydown', e => {
        if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || $('dialog[open]')) return;
        if (e.key === '/') { e.preventDefault(); openFinder(); }
        else if (/^Arrow(Left|Right)$/.test(e.key) && stage.section && $('.spectrum', stage.section) && stage.section.getBoundingClientRect().bottom > innerHeight * 0.3) { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); }
    });
    // Dragging along the strips runs through the bags.
    let scrubbing = false;
    const scrub = e => { const r = $('.spectrum').getBoundingClientRect(), i = Math.max(0, Math.min(WALL.length - 1, Math.floor((e.clientX - r.left) / r.width * WALL.length))), b = WALL[i]; if (b !== shown) { show(b, 'cut', Math.sign(i - WALL.indexOf(shown))); settle(b); } };
    addEventListener('pointerdown', e => { if (e.target.closest('.spectrum') && !e.button) { scrubbing = true; scrub(e); } });
    addEventListener('pointermove', e => { if (scrubbing) scrub(e); });
    addEventListener('pointerup', () => { scrubbing = false; }); addEventListener('pointercancel', () => { scrubbing = false; });
    addEventListener('pointerover', e => { if (e.target.closest('.spectrum')) stage.warm(WALL.filter(b => b.look.print || b.look.figure || b.look.tape)); }, { passive: true });

    // From a wall of bags to a bag's page the one wall grows into the other, and shrinks back on the way home, where the browser can.
    const bagAt = url => (/^\/bags\/([A-Z0-9-]{10})\/$/.exec(new URL(url).pathname) || [])[1];
    const grown = (code, done) => {
        const el = code && $$(`.tile[data-code="${code}"]`).find(a => { const r = a.getBoundingClientRect(); return r.bottom > 60 && r.top < innerHeight; }); if (!el) return;
        const was = $('.stage'); if (was) was.style.viewTransitionName = 'none'; el.style.viewTransitionName = 'stage'; done.catch(() => {}).then(() => { el.style.viewTransitionName = ''; if (was) was.style.viewTransitionName = ''; });
    };
    const quiet = t => { for (const k of ['ready', 'finished', 'updateCallbackDone']) if (t[k]) t[k].catch(() => {}); };      // a move the browser gives up, as to the research files, is no error
    addEventListener('pageswap', e => { if (e.viewTransition) { quiet(e.viewTransition); const to = e.activation && e.activation.entry && e.activation.entry.url; if (to && new URL(to).pathname.startsWith('/research/') && !new URL(to).pathname.startsWith('/research/records/')) e.viewTransition.skipTransition(); }      /* the research files take no part in it */
        if (e.viewTransition && e.activation && e.activation.entry) grown(bagAt(e.activation.entry.url), e.viewTransition.finished); });
    addEventListener('pagereveal', e => { if (e.viewTransition) quiet(e.viewTransition); const from = window.navigation && navigation.activation && navigation.activation.from; if (e.viewTransition && from && from.url) grown(bagAt(from.url), e.viewTransition.finished); });

    // What scripts/draw.js and the tests take hold of: where things hang, the dashed outline, and the search.
    window.RPM = { bagOf, tilePlan, widePlan, chalk, lookUp, step, fonts, get shown() { return shown; }, get lit() { return stage.lit; } };
})();
