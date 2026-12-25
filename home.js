/* The home page: three things that move. The bag at the top opens as the page is scrolled, and the wall of bags is behind it; a bag can be
   pulled out of its row to be seen whole; and the board slides in under its straps.
   Without this file, and for whoever wants no movement, everything stands where it belongs and every bag is a plain link. */
(() => {
    'use strict';
    const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), open = $('.open'), view = $('.view'), doors = $('.doors'), rack = $('.rack'), rows = $('.rows'), deck = $('.deck'), held = $('.held');
    if (!open || !view || !doors || !rack || !rows) return;

    // ---------- The bag opens, and the board ----------
    // How far it is open follows from where the page stands and from nothing else, so whoever stops, turns round or comes back finds what
    // belongs to that place. First the words go, where they are. Then the strap goes, in one piece. Then the halves part along the seam.
    // The wall gets its name while their last edges leave, when they cover no letter of it any more, and only then can its bags be touched.
    const WORDS = [0, 0.107], STRAP = [0.048, 0.226], HALVES = [0.238, 1], NAME = [0.96, 1];      // which part of the way each of them takes. At its end, where .here is, the halves are out and the wall has its name. That is where Open and every link to the wall lead. There it rests for one notch of a wheel, and then the page moves on
    const here = $('.here', open), tag = $('.pull', doors), name = $('.tape', rack), strap = $('.tape', doors), intro = $('.intro', doors), halves = $$('.half', doors), stretch = (p, from, to) => Math.max(0, Math.min(1, (p - from) / (to - from))), told = [], last = {};
    let due = 0, was = -1, seen = 0, rail = 0, way = 1, rest = 0, run = 0, keys = false, free = false;      // free: the wall can be used. told: who wants to know when that changes. keys: it was opened by keyboard
    name.tabIndex = -1;
    const clear = on => {
        if (on === free) return; const at = document.activeElement;
        if (on && keys && at === tag) name.focus({ preventScroll: true });       // before Open is hidden it hands the focus on
        free = on; open.classList.toggle('free', on);
        if (!on && rack.contains(at)) tag.focus({ preventScroll: true });        // and gets it back when the cover comes over the wall again
        for (const f of told) f(on);
    };
    const measure = () => { rail = parseFloat(getComputedStyle(view).top) || 0; way = here.offsetTop; rest = open.offsetHeight - view.offsetHeight - way; was = -1; };
    const part = () => {
        due = 0; if (calm.matches) { tag.tabIndex = 0; clear(true); return; }
        seen = rail - open.getBoundingClientRect().top; const p = stretch(seen, 0.5, way - 1);      // half a pixel either way is none: where the size of the type is a fraction, so is everything measured
        if (p !== was) {
            // The strap goes slack first, as solid as ever, and is gone at the end of that within a few pixels: wherever one stops it is there or not. The words beside it are smaller, and fade
            was = p; const slack = stretch(p, ...STRAP), words = 1 - stretch(p, ...WORDS) ** 3, set = (what, to, ...on) => { to = to.toFixed(4); if (last[what] !== to) { last[what] = to; for (const el of on) el.style.setProperty(what, to); } };
            set('--words', words, intro, tag); set('--slack', slack ** 1.5, strap); set('--tied', 1 - slack ** 8, strap, intro); set('--gap', stretch(p, ...HALVES) ** 1.25, ...halves); set('--named', 1 - (1 - stretch(p, ...NAME)) ** 3, name);
            tag.tabIndex = words ? 0 : -1; doors.classList.toggle('loose', p > 0); doors.classList.toggle('bare', !words); clear(p >= HALVES[1]);
        }
        if (deck && held) { const t = held.getBoundingClientRect(), k = Math.max(0, Math.min(1, (t.top - innerHeight * 0.18) / (innerHeight * 0.8))); deck.setAttribute('transform', `translate(0 ${(-760 * k * k).toFixed(1)})`); }
    };
    const soon = () => { due = due || requestAnimationFrame(part); }, opened = () => Math.ceil(open.getBoundingClientRect().top + scrollY - rail + way);
    const again = () => {                                                       // in a window of another size it stays as far open as it was
        const p = was, far = way, on = seen - way, inside = p > 0 && on <= rest; measure(); if (inside && way !== far && !calm.matches) scrollTo({ top: Math.round(opened() + (p < 1 ? way * (p - 1) : on)), behavior: 'instant' }); soon();
    };
    addEventListener('scroll', soon, { passive: true }); addEventListener('resize', again, { passive: true }); addEventListener('load', again); addEventListener('pageshow', again); calm.addEventListener('change', again); measure(); part();
    // Open scrolls the page, as a hand would, so the bag opens the same way. Whoever scrolls takes over at once, by wheel, finger, scroll bar or key: a browser's own smooth scroll does not always let them.
    // Nothing else stops it halfway: not a second click or tap, not another key, not the pixel or two that a hand resting on a trackpad sends
    const page = document.documentElement, halt = e => {
        if (!run || e.type === 'wheel' && !e.deltaMode && Math.abs(e.deltaY) < 4 || e.type === 'keydown' && !/^(ArrowUp|ArrowDown|PageUp|PageDown|Home|End|Escape| )$/.test(e.key)) return;
        if (e.type === 'pointerdown' && (e.pointerType !== 'mouse' || e.button !== 1 && e.clientX < page.clientWidth && e.clientY < page.clientHeight)) return; cancelAnimationFrame(run); run = 0;
    };
    tag.addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;           // into a new tab or window, as with any link
        keys = !e.detail; if (!keys) tag.blur();                                // a mouse or a finger leaves no focus behind, whose ring would show later
        if (calm.matches) { if (keys) requestAnimationFrame(() => name.focus({ preventScroll: true })); return; }
        e.preventDefault(); if (run) return; const from = scrollY, far = opened() - from, start = performance.now(); let at = from;
        const step = now => {
            if (Math.abs(scrollY - at) > 2) { run = 0; return; }
            const t = Math.max(0, Math.min(1, (now - start) / 800)); scrollTo({ top: from + far * (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2), behavior: 'instant' }); at = scrollY; run = t < 1 ? requestAnimationFrame(step) : 0;
        };
        run = requestAnimationFrame(step);
    });
    for (const what of ['wheel', 'touchmove', 'pointerdown', 'keydown']) addEventListener(what, halt, { passive: true, capture: true });
    rows.addEventListener('focusin', () => { if (!free) scrollTo({ top: opened(), behavior: 'instant' }); });      // a screen reader may walk into the wall while it is covered: then it opens

    // ---------- One bag out of the row ----------
    // The names come in a file after this one, so it waits until the page is ready
    document.addEventListener('DOMContentLoaded', () => {
        if (!window.BAGS || !window.LOOK) return;
        const bags = new Map(BAGS.map(b => [b.code, b])), out = document.createElement('a'), img = new Image(), label = document.createElement('span'), called = document.createElement('b'), code = document.createElement('i'), since = document.createElement('small'), links = $$('li a', rows);
        const EMPTY = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-54 -1 108 164.57"><path fill="#e9e6e0" stroke="#1b1b1a" stroke-width=".8" stroke-dasharray="3 2" d="M38.4 88C38 80 37.6 77 36.8 74 34 58 30.500 43 27.6 34 25 25.500 18 21 11.200 21V15a11.200 14.600 0 0 0-22.400 0v6C-18 21-25 25.500-27.600 34-30.500 43-34 58-36.800 74-37.600 77-38 80-38.400 88H-40.900a6 6 0 0 0-6 6v30.400a8 8 0 0 0 8 8H-35.500c2 5 6 8 11 8h49c5 0 9-3 11-8H38.900a8 8 0 0 0 8-8V94a6 6 0 0 0-6-6z"/></svg>')}`;
        out.className = 'out'; out.tabIndex = -1; out.hidden = true; out.setAttribute('aria-hidden', 'true'); img.alt = ''; img.width = 420; img.height = 640; img.src = EMPTY; label.append(called, code, since); out.append(img, label); rows.append(out);
        const probe = document.createElement('i'); probe.className = 'probe'; rows.append(probe);      // as wide as a bag on the rails
        let on = null, swing = null, finger = false, mouse = null, moved = false, first = links[0];
        const place = a => {
            const r = rows.getBoundingClientRect(), s = a.getBoundingClientRect(), w = out.offsetWidth, high = out.offsetHeight, bag = parseFloat(getComputedStyle(probe).width), half = Math.max(w * 0.4, label.offsetWidth / 2 + 8);
            const x = Math.max(half, Math.min(r.width - half, s.left - r.left + bag * 0.31));      // the middle of a bag lies 0.31 of its sheet to the right of where it shows
            out.style.left = `${(x - w / 2).toFixed(1)}px`; out.style.top = `${Math.max(0, Math.min(r.height - high - 8, s.top - r.top)).toFixed(1)}px`;
        };
        const pull = a => {
            if (a === on || !free) return; on = a; const b = bags.get(a.dataset.code); if (!b) return;
            const src = LOOK[b.code] ? `/pictures/rail/${b.code}.webp` : EMPTY, next = new Image(); next.src = src;
            next.decode().then(() => {
                if (on !== a) return; img.src = src; called.textContent = b.parts.join(' / '); code.textContent = b.code.replace('-', ' '); since.textContent = `${b.told} ${!LOOK[b.code] ? 'No photo yet.' : LOOK[b.code].photo ? 'Photograph.' : 'Drawing.'}`; out.href = a.href; out.hidden = false; place(a);
                if (swing) swing.cancel(); if (!calm.matches) swing = out.animate([{ transform: 'translateY(-1.2rem) scale(.9)' }, { transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.8,.2,1)' });
            }, () => {});
        };
        const back = () => { on = null; out.hidden = true; }, over = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest('.rows li a'); };
        // A bag comes out for a mouse that moves, not for one that rests while the wall slides under it
        addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; moved = !!mouse && (e.clientX !== mouse[0] || e.clientY !== mouse[1]); mouse = [e.clientX, e.clientY]; }, { capture: true, passive: true });
        rows.addEventListener('pointermove', e => { const a = e.pointerType === 'mouse' && moved && e.target.closest('li a'); if (a) pull(a); });
        rows.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') back(); });
        rows.addEventListener('focusin', e => { const a = e.target.closest('li a'); if (a && a.matches(':focus-visible')) pull(a); });
        rows.addEventListener('focusout', () => { if (!finger) back(); });
        // By keyboard the rack is one stop, and the arrows run along the rails
        const stop = a => { first = a; for (const l of links) l.tabIndex = l === a && free ? 0 : -1; }; stop(first);
        told.push(on => { stop(first); if (!on) back(); });
        rows.addEventListener('keydown', e => {
            if (e.ctrlKey || e.metaKey || e.altKey) return; const i = links.indexOf(e.target), n = getComputedStyle($('ul', rows)).gridTemplateColumns.split(' ').length, to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + n, ArrowUp: i - n, Home: 0, End: links.length - 1 }[e.key];
            if (i < 0 || to === undefined) return; e.preventDefault(); const a = links[Math.max(0, Math.min(links.length - 1, to))]; stop(a); a.focus({ preventScroll: true });
        });
        // On a phone a finger runs along a rail and the bags come out one after the other. A tap brings one out; a tap on that one opens its page.
        let from = null;
        rows.addEventListener('pointerdown', e => { finger = e.pointerType !== 'mouse'; from = finger ? e.clientX : null; });
        rows.addEventListener('pointermove', e => { if (from === null || Math.abs(e.clientX - from) < 8 && !rows.classList.contains('hand')) return; rows.classList.add('hand'); const a = over(e); if (a) pull(a); });
        for (const end of ['pointerup', 'pointercancel']) rows.addEventListener(end, () => { from = null; rows.classList.remove('hand'); });
        rows.addEventListener('click', e => { const a = e.target.closest('li a'); if (a && finger && a !== on) { e.preventDefault(); pull(a); } });
        addEventListener('resize', back, { passive: true });
    });
})();
