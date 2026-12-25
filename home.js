/* The home page: three things that move. The two halves at the top part as the page is scrolled, and the rack is behind them; a bag can be
   pulled out of its row to be seen whole; and the board slides in under its straps.
   Without this file, and for whoever wants no movement, everything stands where it belongs and every bag is a plain link. */
(() => {
    'use strict';
    const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), open = $('.open'), view = $('.view'), doors = $('.doors'), rack = $('.rack'), rows = $('.rows'), deck = $('.deck'), held = $('.held');
    if (!open || !view || !doors || !rack || !rows) return;

    // ---------- The two halves, and the board ----------
    const OPEN = 0.72;                                                          // the bag is open at this part of the way; the rest is for looking
    const strap = $('.tape', doors), [first, second] = $$('span', strap), tag = $('.pull', doors), intro = $('.intro', doors);
    const parts = [[$('.half.black', doors), -1], [intro, -1, 1], [first, -1, 1], [$('.half.tan', doors), 1], [second, 1, 1]];
    let due = 0, was = -1, rail = 0, way = 1, wide = 1, across = 1;
    const measure = () => { rail = parseFloat(getComputedStyle(view).top) || 0; way = (open.offsetHeight - view.offsetHeight) * OPEN; wide = view.offsetWidth; across = getComputedStyle(strap).display === 'grid' ? 1.02 : 0.56; was = -1; };       // where the straps lie one under the other, each goes the whole way
    const part = () => {
        due = 0; if (calm.matches) return;
        const p = Math.max(0, Math.min(1, (rail - open.getBoundingClientRect().top) / way));
        if (p !== was) {
            was = p; const far = wide * p * p * (3 - 2 * p);
            for (const [el, side, whole] of parts) el.style.transform = p ? `translate3d(${(side * far * (whole ? across : 0.56)).toFixed(1)}px,0,0)` : '';
            tag.style.opacity = Math.max(0, 1 - p * 8); tag.style.visibility = p > 0.12 ? 'hidden' : ''; doors.style.visibility = p === 1 ? 'hidden' : '';
        }
        if (deck && held) { const t = held.getBoundingClientRect(), k = Math.max(0, Math.min(1, (t.top - innerHeight * 0.18) / (innerHeight * 0.8))); deck.setAttribute('transform', `translate(0 ${(-760 * k * k).toFixed(1)})`); }
    };
    const soon = () => { due = due || requestAnimationFrame(part); }, again = () => { measure(); soon(); };
    addEventListener('scroll', soon, { passive: true }); addEventListener('resize', again, { passive: true }); addEventListener('load', again); measure(); part();
    const opened = () => open.getBoundingClientRect().top + scrollY - rail + way + 2;
    tag.addEventListener('click', e => { if (calm.matches) return; e.preventDefault(); scrollTo({ top: opened(), behavior: 'smooth' }); });
    rack.addEventListener('focusin', () => { if (!calm.matches && was < 1) scrollTo({ top: opened(), behavior: 'instant' }); });      // whoever comes by keyboard finds it open

    // ---------- One bag out of the row ----------
    // The names come in a file after this one, so it waits until the page is ready
    document.addEventListener('DOMContentLoaded', () => {
        if (!window.BAGS || !window.LOOK) return;
        const bags = new Map(BAGS.map(b => [b.code, b])), out = document.createElement('a'), img = new Image(), label = document.createElement('span'), name = document.createElement('b'), code = document.createElement('i'), told = document.createElement('small'), links = $$('li a', rows);
        const EMPTY = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-54 -1 108 164.57"><path fill="#e9e6e0" stroke="#1b1b1a" stroke-width=".8" stroke-dasharray="3 2" d="M38.4 88C38 80 37.6 77 36.8 74 34 58 30.500 43 27.6 34 25 25.500 18 21 11.200 21V15a11.200 14.600 0 0 0-22.400 0v6C-18 21-25 25.500-27.600 34-30.500 43-34 58-36.800 74-37.600 77-38 80-38.400 88H-40.900a6 6 0 0 0-6 6v30.400a8 8 0 0 0 8 8H-35.500c2 5 6 8 11 8h49c5 0 9-3 11-8H38.900a8 8 0 0 0 8-8V94a6 6 0 0 0-6-6z"/></svg>')}`;
        out.className = 'out'; out.tabIndex = -1; out.hidden = true; out.setAttribute('aria-hidden', 'true'); img.alt = ''; img.width = 420; img.height = 640; img.src = EMPTY; label.append(name, code, told); out.append(img, label); rows.append(out);
        const probe = document.createElement('i'); probe.className = 'probe'; rows.append(probe);      // as wide as a bag on the rails
        let on = null, swing = null, finger = false;
        const place = a => {
            const r = rows.getBoundingClientRect(), s = a.getBoundingClientRect(), w = out.offsetWidth, high = out.offsetHeight, bag = parseFloat(getComputedStyle(probe).width), half = Math.max(w * 0.4, label.offsetWidth / 2 + 8);
            const x = Math.max(half, Math.min(r.width - half, s.left - r.left + bag * 0.31));      // the middle of a bag lies 0.31 of its sheet to the right of where it shows
            out.style.left = `${(x - w / 2).toFixed(1)}px`; out.style.top = `${Math.max(0, Math.min(r.height - high - 8, s.top - r.top)).toFixed(1)}px`;
        };
        const pull = a => {
            if (a === on) return; on = a; const b = bags.get(a.dataset.code); if (!b) return;
            const src = LOOK[b.code] ? `/pictures/rail/${b.code}.webp` : EMPTY, next = new Image(); next.src = src;
            next.decode().then(() => {
                if (on !== a) return; img.src = src; name.textContent = b.parts.join(' / '); code.textContent = b.code.replace('-', ' '); told.textContent = `${b.told} ${!LOOK[b.code] ? 'No photo yet.' : LOOK[b.code].photo ? 'Photograph.' : 'Drawing.'}`; out.href = a.href; out.hidden = false; place(a);
                if (swing) swing.cancel(); if (!calm.matches) swing = out.animate([{ transform: 'translateY(-1.2rem) scale(.9)' }, { transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.8,.2,1)' });
            }, () => {});
        };
        const back = () => { on = null; out.hidden = true; }, over = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest('.rows li a'); };
        rows.addEventListener('pointerover', e => { const a = e.pointerType === 'mouse' && e.target.closest('li a'); if (a) pull(a); });
        rows.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') back(); });
        rows.addEventListener('focusin', e => { const a = e.target.closest('li a'); if (a && a.matches(':focus-visible')) pull(a); });
        rows.addEventListener('focusout', () => { if (!finger) back(); });
        // By keyboard the rack is one stop, and the arrows run along the rails
        const stop = a => { for (const l of links) l.tabIndex = l === a ? 0 : -1; }; stop(links[0]);
        rows.addEventListener('keydown', e => {
            const i = links.indexOf(e.target), n = getComputedStyle($('ul', rows)).gridTemplateColumns.split(' ').length, to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + n, ArrowUp: i - n, Home: 0, End: links.length - 1 }[e.key];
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
